# Stats: the three levels and one definition per idea

Item numbers are the ones used across these notes.

21. Restyle (11-09): soft grey panels and rounded corners by hierarchy (tokens in docs/design.md), numbers in the text face.
    Stats reworked (it was 3 collapsible sections repeating every mode, ~11,000 px with 2 weeks of data): one mode at a
    time (`renderStats`, `.seg` of `playedModes`, remembered in localStorage `arithmeticTrainer.statsMode`), 3 tiles (Best (all time) with its day; the chart's dots are Best of the day), the
    progress chart (goal line only on NORMAL120), a month calendar (`calendar`) beside the day panel (`dayPanel`:
    `S.sessionReport` on that mode's rounds only, score chips with × delete, pace sentence, top 5 mistakes), speed per
    operation (`S.timeByOp` of the mode: last day vs before), round of the day (`roundChart`, 3+ points), and the zetamac
    form in a `<details>` at the bottom (`#log`/`#stats/log` → `#stats/add` opens it). Hash `#stats/day/<date>` (end
    screen A, E, ← →): a day link keeps the current or remembered mode if it was played that day, else the day's last
    round's mode (`pickMode`). `#stats/<MODE>[/<date>]` also works. G and L keys are gone. "Copy report for Claude" moved
    to Settings › Backup. Today/Progress/Log panes, `PANES`, `paneLine` and statsOpen are gone.

26. Stats in three levels, one definition per idea (owner's spec, 11-12, from the report "How stats are built in 103").
    - Overview `#stats` (`statsOverview`, test ids `overview-*`), changed by the interview hub: readiness bar per live skill
      (`Skills.readiness`, over every round), accuracy with penalties (numerical test rounds, last 7 days against the 7
      before), one benchmark line (`CO.headline`: last 3 complete Road to 60 sessions, else Zetamac 120 s days of the last 7),
      activity and streak, `D` opens level 2. The milestones, three tiles and "what costs you most" are gone (Road to 60
      still shows them). Level 2 has a skill filter above the mode picker. Arrows = `S.arrow` over `S.weekWindows`.
    - Mode `#stats/mode/<mode>` (`statsModePage`): picker from `P.modeGroups` (Zetamac modes; Road to 60 drills, now in
      `logModes()`; other modes; matrices, Finance, Learn and × ÷ mixes one entry each with a select), tiles (last 7 days,
      best of all time, trend word), the progress chart (goal 18 / 25 / 60; `picks` makes a click or Enter open the day via
      a `chartpick` event), calendar beside `<details>` panels: time per operation (`S.opMedians`), round of the day without
      coach rounds (all modes, one rule), Road to 60 categories (`categoriesTable`, shared with Road to 60) on P2/P3/NORMAL120,
      weak facts. Zetamac 120 s: "all 120 s rounds", and `ui.benchOnly` ("Benchmark only") keeps coach block 6.
      The zetamac.com form is here (`#stats/add`).
    - Day `#stats/day/<date>` (`statsDayPage`, `pickMode` with the day) and round `#stats/round/<id>` (`statsRoundPage`:
      `endBody` / `interviewBody`, split out of the end screens, with `S.roundReport(rounds, round, asOf)`). Esc: round →
      day → mode → overview. Old `#stats/<MODE>[/<date>]` → the mode or the day.
    - One definition per idea: wrong = `S.isWrong` (wrong attempt, `correct: false` or skipped; factStats, coach,
      sessionReport); accuracy = 1 − share with a wrong attempt; freeze (in a round) / stall (in history) / above target
      (coach) in the UI copy; time aggregates are medians (`timeByOp`, interview end screen, no "Mean" in Time spread);
      trend per practice day. `sessionReport` medians fall back to all answered questions for non-arithmetic modes.
      `S.estimate120` is gone; the report's estimate is labelled "Coach estimate". `rAbout` states these rules.
    - `CO.snapshot(rounds, today)`: categoryStats, estimate, mastered, families, accuracy, accuracyState, progress, plan and
      categoryStats before today, once per render (Road to 60 and the overview).
    - Departures from the spec, on the owner's simplicity rule: English labels (owner's choice), numbers in the text face
      (not mono), coach rounds left out of every mode's round-of-the-day.
