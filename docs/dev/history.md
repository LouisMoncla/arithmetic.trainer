# What was done, in order (background, not rules)

Item numbers are the ones used across these notes.

1. Built the trainer to a long spec: modes, steps, weak-fact engine, interview mode, log, settings,
   inline SVG charts, JSON export/import, keyboard only.

2. Removed the correct-answer flash; reorganised the top bar and home.

3. Weighted tables mode (Review, key W) and the tables heatmap with Combined / × / ÷ views
   (division laid out divisor × answer, × and ÷ weighted separately).

4. Session page (key E): one day analysed: scores vs threshold, pace by thirds, mistakes and freezes
   with advice, ops today vs usual, facts that moved. Deep links `#session/YYYY-MM-DD`, `#review/div` (now `#stats/day/…`, `#review/div`).

5. Charts reworked to data-viz rules (thin marks, legends, crosshair tooltips, table twins).

6. Redesign with the frontend-design / web-design-guidelines / design-system / Playwright skills:
   home leads with the next round (hero + one Start button), sentence case, no meta strings,
   accessibility fixes (skip link, labels, live regions, focus), Intl dates, test ids, Playwright E2E,
   design docs in `docs/`.

7. "Copy summary" became a full report for Claude.

8. Git prep: .gitignore/.gitattributes, removed personal seed data, fixtures for tests, MIT license.

9. Published on Vercel; added optional Supabase accounts with sync, privacy page, CSP headers.

10. Post-round analysis on the end screen (`Stats.roundReport`): a summary (4 tiles + up to 3 takeaways),
    then details below (time per question, thirds, per op vs usual, time spread, freezes, facts, every question).

11. Simpler layout: tabs are Play · Review · Stats · Settings. Session (shown as "Today"), Progress and Log
    became collapsible `<details>` sections of Stats (`renderStats`, `PANES`: day, progress, log), each built
    on first open, with a one-line summary while closed; open state per browser in localStorage
    `arithmeticTrainer.statsOpen`. Routes: `#review/<view>`, `#stats/<section>/<arg>`; old hashes redirect
    (`MOVED`). Keys kept: R review, E G L open a section, A opens Stats.
    Play: one recommendation tag, the step block is one line, backup reminder from 10 rounds.

12. Plain names. Steps and their modes are shown as Step 1 Foundations (P2), Step 2 Speed (P3), Step 3
    Interview-ready (NORMAL120); ids in data stay P2/P3/P4. Users see "day" where the code says session.

20. Road to 60 is the first page (reversed in item 23); Play is only the modes (owner's call, 11-09). Nav order: Road to 60, Play, Learn, Review,
    Finance, Stats, Settings; Matrices left the top bar (key X, and the last row of Play, `play-matrices`). The bare URL and unknown
    hashes route to `road`. With no rounds, Road to 60 shows "How it works" (`road-intro`) instead of Gap to 60 and Milestones.
    Play: `pageHead` + the mode groups (`play-modes`), no hero, no recommendation tag, no step block (steps are still computed and
    in the report, just not shown on Play); a click starts a mode (Custom opens its form), 1–9 0 / arrows select, Enter starts.
    Once Weighted tables holds row 1, plain Tables is a row on key T under it (`play-plain-tables`). End-screen H is labelled Play.
    `CO.estimate` returns `coverage` (share of Normal's questions in measured categories) and `shown` (≥ `CO.MIN_COVERAGE`, 0.5):
    below that the estimate is "–", since it would mostly be the targets. E2E `openApp(page)` with no hash opens Play; pass
    `null` for the bare site.

23. Play first, and the name 103 (owner's call, 11-10): a new user's first and only game should not need the coach.
    - The bare URL, unknown hashes and the brand go to `#play`; nav order Play, Road to 60, Learn, Review, Finance, Stats;
      help dialog "P C N R Q A S". Road to 60 keeps its "How it works" intro for a user with no rounds.
    - Play's `MODES` start with NORMAL120 (key 1, selected on first open), then Tables 2, Foundations 3, Speed 4; the rest
      unchanged. `modesFor` swaps the TABLES entry for Weighted tables by id (row 2), plain Tables stays on `T`.
    - The top-bar brand `103` is 32px bold (`--t-xl`, weight 700), much bigger than the tabs.
    - Name: brand `103`, `<title>` and og:title "103 Mental Math", privacy page, report heading `# 103 report`, import error,
      docs headings. Export downloads `103-YYYY-MM-DD.json` (`.gitignore` has both patterns). Kept on purpose: localStorage
      keys `arithmeticTrainer.*` (renaming loses everyone's data), `arithmetictrainer.vercel.app` (Vercel project and
      Supabase redirects; to move later), package.json and the repo name.

24. The logo (11-10, owner's logo): the brand link in the top bar (`.brand`, index.html and privacy.html),
    Set in **Monaspace Argon** Regular, self-hosted at `fonts/MonaspaceArgon-Regular.woff2`
    (SIL OFL, licence in `fonts/OFL.txt`): the one exception to the system font, for the logo only. A click on the
    logo always goes home (`go(HOME)` in ui.js, even from home itself). Home is `HOME` (`'play'`), used by the
    bare URL, unknown hashes and the logo: change it there to change the first page.
