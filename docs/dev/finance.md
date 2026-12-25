# Finance tab

Now inside Train (`#train/fin…`; `#finance…` links redirect, `Q` still opens it). "Tab" and `#finance` below mean that page.

Item numbers are the ones used across these notes.

16. Finance tab (key Q, `#finance`, `js/finance-*.js`), built to a long spec in 3 reviewed steps (engine + quant, finance
    templates, concept bank) then the screens. Questions come from templates: `F.make(templateId, seed)` always gives the same
    question, its answer, tolerance, worked steps and wrong options (plausible mistakes), all from the same drawn parameters.
    57 procedural templates (4 arith wrapping `G.makeQuestion`, 15 quant, 38 fin) + 78 concept questions; `tests/finance.test.js`
    checks each template on 1,000 seeds against an independent reference (add one for every new template, or the test fails).
    Answers: `F.parse` reads `%`/`bp` suffixes into the expected unit, commas as decimals; tolerances exact | round (dp) | abs | rel.
    Sprint = `Game.startFinance` in the overlay: auto-accept only when the typed value equals the displayed answer (`F.autoOk`,
    exact/round templates); rel/abs estimates need Enter; Tab skips (`skipped`, counts as a miss), time-up leaves `unanswered`.
    The question is a sentence, so the overlay shows it in the text face with the unit beside the box and the answer instruction
    under it (`g-hint`, as for fractions). Practice / Intuition / Interview mix run on the page (explanations need room); a session
    is saved as one round when it ends or you leave (`kit.onLeave` hook in `route()`, and `pagehide`). End screens rebuild every
    explanation from (tpl, seed). `S.financeStats`: per template/category/family attempts, first-try accuracy, median time;
    `F.weight` (1 + 2 × wrong rate + slowness vs the family median, ≥ 1; unseen 3) drives adaptive picks and the 5 weakest.
    Op `fin` has no fact keys (`G.factKeys` → []), so it stays out of the weak-fact engine, stall rule and per-op timing.
    Pause and learn (`H` or a button, sprint only; `H` never appears in an answer): `st.paused` freezes `tick()`; on resume `st.t0` and `st.qStart` move by the pause,
    so neither the round nor the question counts it. The panel shows answer, formula, steps, why (from `st.q`); then the same
    question comes back and typing the answer moves on with no point: saved `learned: true, pausedMs, correct: false` (a miss in
    `S.financeStats`, kept even when the clock then cuts it off). A wrong Enter writes "Press H to pause and learn" in `g-method`. Finance rounds' `.g-center`
    starts at the top with auto margins (not `justify-content: center`) so a tall solution scrolls instead of hiding the question.
    `P.summary` has a "Finance tab" section.
    Formula line as maths: each quant/fin template has `tex` (a LaTeX subset, the `TEX` map at the end of finance-templates.js)
    next to its plain `formula`. `AT.TeX.render(tex, formula)` gives MathML (`alttext` = the plain formula) or, if it cannot
    parse, the plain text. Chosen over KaTeX/MathJax: no dependency, works offline, ~200 lines. Brackets group so `(1 + r)^t`
    raises the whole bracket; plain brackets don't stretch, `\left \right` do; `math-style: normal` gives display-size fractions.
    All Finance maths is drawn: prompts, steps, why sentences, options and explanations are rich text, prose with maths
    between `$…$` (`TeX.rich` on screen; `F.make` adds plain twins `promptText`/`stepsText`/`whyText`/`optionsText`, which
    are what rounds store as `shown`/`answer`). `tests/tex.test.js` fails on maths left outside `$…$` or that does not parse.
    Round screen: `#game.fin .g-center > * { flex-shrink: 0 }`, else a question with `overflow` set collapses when the
    pause-and-learn solution is taller than the window (it did at 100% zoom). `#finance/q/<id>/<seed>` reopens any question (the code is shown after answering).

30. Finance Superday upgrade (owner's prompt, BofA COO Superday; branch `feat/superday`).
    - **112 calculation templates** (57 + 55 new from the coach's spec; 9 of the spec's 64 were already there: pct.of,
      pct.change, rule72, pv.annual, real.rate, bond.price.2y, var.gauss, var.horizon, nii, which took the spec's legend,
      shortcut, pitfalls and target). New: `js/finance-sd1.js` (units & %, FX, rates, bonds) and `js/finance-sd2.js` (equities,
      options, derivatives, risk, bank ratios, operations, probability) via `F.define` (core); topics reach the filter by
      their `category`. Older templates' teaching data: `js/finance-meta.js` (`F.addMeta`).
    - Every numeric template has `legend`, `shortcut`, `target` (s), `pitfalls` (`{ tag, text, value(p), applies }`), and a worked
      `example` for the spec ones. `tests/finance-superday.test.js`: examples, 1,000 seeds, pitfalls clear of the answer
      (twice the tolerance), legend completeness (symbols read from the TeX; acronyms like EL stay whole, products like rT split).
    - Parser: `k`/`m`/`bn` read in the answer's unit, `a/b` for templates with `fracInput`, a `rel` tolerance may carry an
      absolute floor (`abs`). **Sprint auto-accept also fires when the typed value equals the displayed answer**, estimates too.
    - `js/finance-tags.js` (pure): `detect(q, given, ms)` (pitfalls, then generic ×10^k / sign / inverse / within 10%, then
      TIMEOUT), `tagOfRecord(rec)` (the person's `tag` + `tagBy: 'user'` first), `top`. Practice stores `tag` at answer time and
      lets the person change it with `1–7` before the round is saved (saved rounds stay immutable); sprint records keep
      `wrongGiven` (first wrong value) so the end screen can tag them.
    - `js/finance-teach.js`: `cardHtml` (Practice, the sprint pause panel, the end screen list), `methodHtml`
      (`#finance/method`, key M, `@media print`), `timeLine` ("12.4 s / target 15 s", bold over). `F.group`/`F.groupRich`:
      thin spaces (U+202F, `\,` inside maths) for numbers of 10 000 or more in the card, feedback line and Method sheet only.
    - `S.financeStats` adds per template/topic `over` (share over target), `target`, `tags`, `lastMissTag`; `F.weight` adds
      over + 0.5 for a tagged latest miss. Report: per topic accuracy, median vs target, within target, tags.
