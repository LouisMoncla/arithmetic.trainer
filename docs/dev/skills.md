# Skills, Train, Today, net scoring

The app is built around interview skills (owner's spec "interview hub", 2026-12-25). Zetamac is the warm-up and the weekly benchmark.

- **Tabs** (`TABS` in ui.js): Play `P`, Today `T` (first page), Train `R`, Learn `L`, Stats `S`. Theme is `I`, Settings `,`.
  `C Q N A X E` still work. Old hashes redirect (`MOVED`): `#road` → `#train/arith/road`, `#finance…` → `#train/fin…`,
  `#matrices` → `#train/tricks/matrices`, `#review…` → `#stats/facts…`. `go` and `setHash` rewrite them too.
- **Play** (`#play`, js/play-ui.js) is free play: `baseOpts` marks a round started there, and `K.addRound(round, true)` saves
  it with no Today tag and no `extra`. It counts in Stats and readiness as usual. Train › Arithmetic holds Road to 60 and a
  link to Play.
- **Registry** (`js/skills.js`, pure): `SKILLS` (status `live` or `soon`; each mode has `launch` = a startMode id, or `route`),
  `TARGETS`, `skillOf(round)` (null for study rounds: Taylor, linear algebra, other decks) and `readiness(rounds, id, today)`.
- **Readiness** 0–100, null below 3 rounds. Arithmetic: last 10 `NORMAL120` rounds against 60, any age. Numerical test: 60% accuracy +
  40% net / (0.75 × questions), last 10 rounds in 14 days. Others: 60% first-try accuracy (a corrected typo counts against you) +
  40% score / target; accuracy alone without a target. Review rounds do not count.
- **Train** (`js/train-ui.js`): cards, `#train/<id>` pages; arithmetic, finance and matrices are the older screens opened through
  `K.openScreen(name, parts)`, so they read their route from `K.parts()`.
- **Net scoring**: the interview engine only. Enter sends, Tab skips, +1 / −`settings.negMark` / 0; no score or flash during the
  round. Rounds add `right wrong skipped penalty` (absent = old scoring). Readers derive from questions with `S.tally`.
  Modes: `INTERVIEW` (80 q), `INTERVIEW-short` (session block), `INTERVIEW-review` (`settings.review`). Helpers in stats.js:
  `outcome`, `tally`, `accuracyRate`, `attemptRate`, `shouldSkip`.
- **Today** (`js/today.js` pure, `js/today-ui.js`): a session round carries `today: { budget, block, kind }`, never `coach`.
  The plan is computed from rounds before the session's first tagged round, so nothing else is stored and a reload rebuilds it.
  Budget is locked once started. Skill order (`ranked`): not practised on either of your last 2 practice days first (oldest
  first), then lowest readiness; arithmetic joins only when it is the weakest. With 10 minutes there is one skill block, so a
  skill can wait more than 3 sessions. Review (20, 30 min): missed arithmetic, trick and numerical questions of the last 7 days,
  as one net round; finance, probability and matrices are not replayed. Weekly test (30 min): full sim + 120 s benchmark.
- **Return to Today**: launchers call `K.expectRound(tag, screen)`; every saver goes through `K.addRound`, which tags the round and
  comes back to Today. Leaving for another screen drops the tag. A new round type needs `K.addRound` to work in a session.
- **End screens in a session**: a net round (`S.isNet`: interview engine, deck sprints) stays on its end screen with
  "Continue the session" (Enter); other rounds go straight back to Today. `Today.stamp` tags a round; a tagged round is never
  `extra` (Road to 60's flag), and load and merge strip it from any that were.
- **No repeats**: an interview round never shows a question twice and holds each of the five types once in every five; a deck
  sprint never asks a card (or the same text) twice and ends early if the cards run out. Estimates show the accepted range
  (`G.ESTIMATE_HINT`), the one extra line allowed on the game screen.
- **Penalised rounds** (`Skills.penalised`): numerical test rounds and probability sprints make up "Accuracy with penalties"
  and the report's accuracy lines. In probability readiness a skip is left out, as in the numerical test. Taylor sprints
  also never repeat a question (`T.unasked`) and end early when none is left.
