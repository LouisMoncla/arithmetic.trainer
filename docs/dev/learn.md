# Trick modes, lessons, Matrices, Combinatorics, Taylor

Item numbers are the ones used across these notes.

13. Trick modes (played from Learn › Play the tricks, keys 1, 2, 3): Squares, % and fractions (id PERCENT), Mixed tricks. Questions are op `tr` with a `type`
    (sqmem sq5 sq50 sq100 diff x11 x25 near100 pct pctswap frac dec2frac fracadd fracsub), fact key `tr-<type>`,
    settings `{ types, duration }`. Fraction answers (`q.frac = [n, d]`, lowest terms) get two boxes in game.js:
    numerator, then denominator, each auto-accepted; fracadd/fracsub store a and b as [n, d] pairs.
    `G.makeTrick(type, a, b)` rebuilds one (replays, drills); `G.trickAdvice` works the shortcut on the question.
    Outside the steps; kept out of drill targets, mistakes replay and per-op times (`ZETAMAC_OP` in stats.js),
    like interview questions. Fractions take decimal answers (the input allows a point only for those).
    Trick modes only: Tab skips; stored as `unanswered: true, skipped: true` (out of every timing stat, a miss in factStats).
    Fraction answers show "In lowest terms" under the boxes (the one extra line on the game screen, on purpose).

14. Learn tab (key N, `#learn`, `#learn/<type>`): a lesson per trick from `js/lessons.js`, worked examples from
    `G.trickQuestion` + `G.trickAdvice`. Practice = `Game.startPractice` (kind `practice`: no clock, `count` questions,
    a wrong full-length answer or Tab shows `#g-method`; questions get `method: true`); learn-ui.js never saves it.
    Timed round = mode LEARN. `logModes()` in ui.js adds played LEARN-<type> modes to Log, Progress and fatigue notes.
    Fractions by heart (`#learn/fractions`, `AT.Lessons.HEART`): trick types `fd` (3/7 → decimal) and `df` (0.429… → 3/7)
    over `G.HEART` (49 pairs). `G.heartDecimal`: exact if it terminates, else 3 places rounded, with the cut-off form
    accepted as `q.answerAlt` (not saved). Fact keys add `fr-n/d` per pair (both directions share it);
    `S.fractionCells` weights pairs like weighted tables, `S.fractionPool` feeds `makeMixedGenerator`.
    Its rounds store `settings: { types: ['fd', 'df'], lesson: 'fractions' }`, so `S.effMode` gives LEARN-fractions.

15. Matrices page (key X, `#matrices`, linked from Learn): 2 × 2 matrix products. Options as segmented toggles, remembered in
    `settings.matrix` (added to `defaultSettings`, so `migrate` keeps it): `set` ℤ/ℕ, `max` 9 | 12 | 'custom' with `customLo`/`customHi`
    (−99 to 99, From < To, else Start is disabled), `duration` 60 | 120. Default ℤ −9 to 9. Rounds store the resolved `{ lo, hi, duration }`;
    `G.matrixRange` also reads the first form `{ set, max }`.
    Questions are op `mx`: `a`, `b`, `cells` row-major 4-arrays, `shown`/`answer` as text ("(1 2; 3 4) × (5 6; 7 8)",
    "(19 22; 43 50)", typographic minus) so every existing table renders them. `G.makeMatrix`, `G.matrixQuestion`,
    `G.makeMatrixGenerator`, `G.matrixAdvice` (row times column, used for freezes). Fact key `mx`; like `tr`/`iv` it is out
    of the stall rule, drill targets and per-op timing. `Game.startMatrix`: four boxes in a bracketed grid; Space =
    next box (wraps), arrows = neighbour, auto-accept when all four are right, Enter outlines wrong filled boxes (`.bad`,
    cleared on edit), Tab skips. Each option combination is its own mode in Log/Progress/report (`logModes()`,
    `reportModes()`); "Drill these slow questions" on a matrix end screen replays matrices (`playMatrix(settings, replay)`).

25. Combinatorics (11-10): trick mode `COMBI` (Learn › Play the tricks, key K; `learn-play-COMBI`), trick types `fact`
    (n!, n 3–10, shown `7!`) and `binom` (n choose k, n 4–10, k 2…n−2, shown `10 choose 3`), built by `makeTrick` with
    `factorial`/`choose` in generator.js. Advice works binom with the smaller k (8 choose 5 = 8 choose 3 = (8 × 7 × 6) ÷
    (3 × 2 × 1)). Lessons group "Combinatorics" in lessons.js (so Learn has both). Outside the steps like the other tricks;
    in `LOG_MODES` and `REPORT_MODES`.

27. Learn › Taylor expansions (owner's spec, 11-12), `js/taylor.js` + `js/taylor-ui.js`, route `#learn/taylor`.
    - Library `T.LIB`: 59 expansions in 4 tiers (24 basics at 0, 14 composed and products, 9 at a ≠ 0, 12 asymptotics and
      quant). Each is exact rational terms `{ k, c: [num, den], s? }` (s = a symbol from `SYM`: π, √3, ln 2, ln a, α(α − 1)…,
      n(n − 1), D, C, 1/√(2π)) in a variable (`x`, `h = x − a` shown as (x − a)ᵏ, 1/n, r, σ, Δy, Sσ√T), with an optional
      prefix (e(…), Stirling's) or head (ln n + γ). `rhs` renders TeX (tex.js, `\operatorname` names, FR or EN) and plain
      text from the same terms. `tests/taylor.test.js` checks every expansion at every order numerically against functions
      written in the test: the error ratio at x and x/2 must be ≥ 0.75 × 2ⁿ⁺¹ (o(xⁿ); a zero next coefficient only raises
      it). The owner's coefficients all passed unchanged.
    - Questions (`T.question`): f2dl (6 right-hand sides), dl2f (6 function names; formula-only tier 4 items `noReverse`),
      est (tier 1 with `fn`: 6 values to 4 decimals). Wrong choices from the coefficients (`candidates`): sign flip of a
      non-leading term, k! ↔ k, a `WRONG` coefficient or ×2 / ÷2, a dropped term, a sibling (`SIBLINGS`) in this variable,
      the remainder one lower, or one higher only when that is false, expanded in x instead of x − a, f(a) left out;
      deduplicated on the plain text; last resort a scaled coefficient. Tier 1 asks orders `from`–`to` within its stored
      terms; tiers 2–4 their own order.
    - Settings `settings.taylor` (`T.settings` fills defaults: tiers [1], types f2dl dl2f, orders 2–5, FR, penalty 1).
      Learn: 20 items from `T.pickSet` (unseen in that type 6, weak 4, improving 2, ok 1, mastered 0.3), H shows the method
      (`hinted`). Sprint 60/120 s on the page (interval + Date.now), Tab skips, no feedback, +1 / −penalty.
    - Saved as mode LEARN, `settings.lesson` 'taylor-learn' | 'taylor-sprint-60' | 'taylor-sprint-120' (so `S.effMode`
      gives LEARN-taylor-…, in `logModes()` and Stats › Other › Learn); questions `{ op: 'ty', key, type, order, correct,
      chosenIndex, timeMs, hinted, shown, answer, given, skipped? }`. Fact key `ty-<key>` (`G.factKeys`); a hinted answer
      counts as wrong in `factStats`; `ty` is untimed (no stall rule) and out of the drills. Mastery (`T.mastery`): the last
      3 days with answers on that expansion, Learn and Sprint together (owner's addition), all right (a skip is not), no hint,
      median under 6 s. Report: `## Taylor expansions (Learn)`.
    - Relearning loop (owner's addition, `T.relearn`): in Learn, a wrong or hinted answer comes back once, 3–5 questions
      later in place of the item there (the set stays at 20; the last slot when nearer), as another allowed type, else another
      order, else the same; comebacks carry `again: true` (shown "Again", saved on the question) and never come back.
    - Departures from the spec, on the owner's simplicity rule: tex.js instead of vendored KaTeX (no new dependency), English
      copy, the o(xⁿ) ratio test (≥ rather than ≈ 2ⁿ⁺¹), tiers 2–4 at their own order, estimation on tier 1 without
      parameters, no "extra term" wrong choice (a higher term under o(xⁿ) is still true), rounds saved as LEARN.
