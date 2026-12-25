# Road to 60, the warm-up switch, the accuracy round

The older Play page is now Train › Arithmetic.

Item numbers are the ones used across these notes.

17. Warm-up switches to Weighted tables (`P.recommend` → `warmMode`): plain Tables until 150 of the 187 table facts (66 × pairs,
    121 ÷ directions, 2–12) have 2+ answers (`S.tableCoverage` over `S.tableCells`, so Foundations answers within 2–12 count too),
    then Weighted tables. History only grows, so it never switches back. Road to 60 only: Play has its own
    Weighted / Not weighted toggle on the Tables row, off until chosen.

18. Road to 60 (key C, `#train/arith/road`, old `#road` redirects; `renderRoad` in road-ui.js, logic in `js/coach.js`), from the coach spec with the user's changes:
    its own page (Play, Learn, Matrices, Finance unchanged, nothing locked); benchmark = coach block 6 only. `G.classify(q)` gives
    one category per question (units-only carry/borrow, sub-cross100 when a+b ≥ 100, mul/div-table, mul/div-big-N, comp-100/ten).
    Category medians: Foundations/Speed/Normal 120 rounds only (coach or not, extra included), last 3 days with such rounds,
    widened day by day up to 10 until 15 answers, else flagged and the target used. Estimate = 120 / Σ freq × median, freq from
    20,000 questions of the real Normal generator (seed 12345); all at target → 62. Lost time = freq × max(0, median − target).
    `CO.plan(rounds, day)`: blocks 1 warm-up (follows the Weighted tables switch) · 2 P2 ×2 · 3/4 focus drills ×3 · 5 P3 ×4 ·
    6 Normal 120 ×2; every 7th coach day a test day (1, 2, then 4 × Normal 120). Focus picks use data before today (stable all
    day), by family since item 19 (complements no longer picked); mastered (≤ target at the end
    of 3 complete sessions in a row) leaves the pool. Progress is read from today's `coach`-tagged rounds, so reloads resume.
    Milestones 40…60: 2 complete sessions in a row; gate: 3 at 60 (one-time "Next: …" message). Drills show `G.hint(q)` after
    5 s (`opts.hint` in `Game.startZetamac`, Settings can turn it off; answered questions keep `hinted`). End screens of every
    + − × ÷ round also list answers over 8 s with the method (`S.freezes`, `over8`). Report: `## Coach (Road to 60)`.

19. Road to 60 fixes (user report, export of 11-09):
    - Day boundary: rounds after midnight were not tagged extra because the session (calendar day) had changed. A day now ends at
      05:00 across the whole app (`S.dayKey`); schema 3 retro-tags with `CO.tagExtras` (non-coach, non-EXTERNAL rounds started after
      the day's completing benchmark round).
    - Focus picks by family (`CO.families`): + and − (add, sub, comp), × big, ÷ big, summed lost time. Focus A/B = drills of the two
      costliest; + / − picks its costliest drillable key; × / ÷ big gets a mixed drill on its 3 worst N (`settings.n` an array).
      The complements override is gone (complements have no Normal frequency, so never picked; key 1 only).
    - Accuracy (`CO.accuracy`): Σ freq × wrong rate × max(0, median wrong − median clean) per category with ≥ 5 wrong and ≥ 5 clean
      (window widened like medians); overall rate and medians only as text. Takes Focus A when larger than the top family and in the
      pool (`CO.accuracyState`: out after 3 complete sessions in a row under 8%, that day's own Normal-format answers; back above 12%).
      Accuracy round = R60 drill `acc`, P3 generator, `opts.strict` in `Game.startZetamac`. Key 6 on Road to 60. (Changed in item 22.)
    - Trends (`S.trend(sessions, threshold, latest)`): regressed on the session number (the chart's x), not the point index;
      only sessions within the last 14 of the latest overall, needing 4 spanning 7 days (else "Not enough data yet"); per session.
      Projection only then: a range from slope ± 1 SE (`S.fit`), 'plateau' when slope ≤ 0.2, slope − SE ≤ 0 or > 90 sessions.
      `P.projectionText` is the report's (`P.trendText` was removed with the Progress page, item 26). Road to 60 has no regression (its category
      trend compares two windows).
    - Round-of-the-day chart (`roundChart` in stats-ui.js, every mode panel and the Road to 60 warm-up curve): `S.roundIndexAverages`
      buckets rounds 12+ together (`ROUND_CAP`) and keeps only round numbers with 2+ days ({ idx, label, avg, n, days }); drawn
      with `C.line` (`xDomain`, `xTicks` 1 3 6 9 12, `xFmt`, `tips`, series `marks`), no value labels, table twin. Mode panels show
      "Best (all time)". `tests/e2e/charts.spec.js` checks at 1366 and 390 that no two labels in any chart intersect.

22. Accuracy round and the Squares practice range (owner's report, 11-10):
    - Accuracy round: the first wrong digit used to end the question (`{ unanswered, missed }`), so fast typing spilled the
      next digits into the next question (a second miss) and the end screen's first-try accuracy, which only counts answered
      questions, read 100%. Now a digit that is not a prefix of the answer loses the point (`st.noPoint`) and the question stays
      until the answer is typed: saved answered with `noPoint: true`, no score; each slip from a right prefix to a wrong one is
      one wrong attempt (`strictCheck` in game.js). Old `missed` questions still show "Missed (wrong digit)".
    - Squares practice range (Learn, `#learn/sqmem` only): From and To (2 to 50, From < To, `G.validSquares`) above the rule,
      remembered in `settings.learnSquares` { from, to } (saved on each valid change and when practice starts; read with
      defaults by `practiceRange`, no migration). Practice passes `sq: [from, to]` in its settings and `trickQuestion(type, rng,
      settings)` reads it; the worked examples use it too. Enter in a box practises (form submit). The timed Learn round, Squares
      on Play and every saved round stay 11–30, so Stats, the facts view (`tr-sqmem`) and the report keep one meaning. A range form on
      Play's Squares (each choice its own mode) was built first and dropped on the owner's call: too much for the stats.
