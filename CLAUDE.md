# CLAUDE.md — project context for Claude Code

Read this first. `README.md` is the user-facing guide (modes, keys, steps, deploy); this file is
the engineering context: what exists, why it is built this way, and the rules to keep.

## What it is

**103** ("103 Mental Math" in the tab, a name, so capitalised despite the sentence-case rule): a Zetamac-style mental-math trainer for quant-interview prep. It was called
Arithmetic Trainer until 11-10; storage keys, the repo and the URL keep the old name on purpose. Live at
**https://arithmetictrainer.vercel.app/** (Vercel, auto-deploys `main`). Repo:
`github.com/LouisMoncla/arithmetic.trainer`. Two people work on it (owner + a friend), both with
Claude Code. MIT licensed.

It began as a local, offline, single-user tool (double-click `index.html`) and is now also a public
website with optional accounts. Both ways of running it must keep working.

## Hard constraints (don't break these)

- **Plain HTML/CSS/vanilla JS, no build step, no framework, no bundler, no ES modules.** Classic
  `<script>` tags in a fixed order sharing one global `window.AT`, because ES modules fail on
  `file://`. Logic modules also `module.exports` so `node --test` can load them.
- **Must work from `file://`** (offline, no server). Sync is simply off there.
- **Black and white only.** Grey tokens only (`--bg --fg --mid --soft --line --grid --surface --surface-2 --chip --ink-2`;
  values in `docs/design.md`), no accent or status colours, no green/red feedback. Emphasis = inversion or weight.
- **Minimal, keyboard first.** System UI font for words and tabular numbers (mono only in `kbd`), soft grey panels to
  group, rounded corners by hierarchy (`--r-s/m/l/pill`, see `docs/design.md`; changed 11-09 on the owner's request), no shadows, no transitions or animations, sentence case (no `text-transform: uppercase`),
  no "a · b · c" dot-joined strings.
- **The game screen shows only question, answer box, timer, score** (one exception: the accepted range under an estimate). No flash on a correct answer
  (it costs reaction time; removed on purpose). Zetamac modes auto-accept a correct answer with no Enter.
- **Features, modes, keys and the saved-data format don't change casually.** Old exports must still
  import (`Storage.migrate`). If the schema must change, bump `SCHEMA` and migrate.
- **Never seed or ship personal data.** New users start empty (the owner's old scores used to be
  seeded; removed). Exports (`103-*.json`, older `arithmetic-trainer-*.json`) are git-ignored.
- Don't add dependencies to the app. `package.json` dev dependencies are for tests only.

## Layout

```
index.html, privacy.html, css/style.css (tokens on :root, dark mode by media query + [data-theme])
js/ui.js            shell: shared state, helpers, routing, keys, theme, init, AT.UI.kit / addScreen
js/play-ui.js       launching rounds, the Play page, Custom              js/road-ui.js    Road to 60 page
js/today.js, today-ui.js  the daily session (first page)                js/skills.js     skill registry, readiness
js/train-ui.js      Train cards and skill pages
js/end-ui.js        end screens, one-round analysis                           js/learn-ui.js   Learn, lessons, Matrices page
js/stats-ui.js      Stats (overview, mode, day, round)                        js/review-ui.js  facts heatmap (Stats)
js/settings-ui.js   settings, backup, account                                 js/game.js       the round loop, all round kinds
js/generator.js     questions, fact keys, mode settings                       js/stats.js      days, weak facts, reports per round
js/coach.js         Road to 60 logic            js/progression.js  steps, Claude report        js/storage.js    load, migrate, export
js/sync.js, config.js  optional accounts        js/charts.js       SVG charts                  js/app.js        bootstrap
js/finance-*.js     Finance (core, templates, sd1, sd2, meta, tags, teach, bank, ui)
js/taylor*.js, linalg*.js, decks.js, deck-ui.js, proba*.js, decks/*.js, tex.js, expr.js, plot.js, lessons.js   Learn
tests/*.test.js (node --test), tests/e2e (Playwright), docs/design*.md, docs/dev/*.md, supabase/schema.sql, tools/
```

A screen file takes shared helpers from `AT.UI.kit` and registers with `AT.UI.addScreen`. `data` is replaced on import and
sync: get it through `K.bind` or `K.data()`, never keep your own copy. Screen key handler: `K.setKeys` / `K.screenKeys`.

Tabs: one list, `TABS` in ui.js (Play, Today, Train, Learn, Stats). Save a finished round with `K.addRound` (second argument true for Play: never Today's or "extra"). Play's rows and toggles: `ROWS` in play-ui.js (a toggle only picks which stored mode id to start).
Road to 60 is due to be demoted: add nothing to it, and keep its code in road-ui.js and coach.js.

Script order matters (see index.html): logic files (skills before progression), then game → ui → the *-ui files → decks/*.js → app.

## Touching a feature? Read its notes first

| You change | Read |
|---|---|
| Today, Train, skills, net scoring, tabs | `docs/dev/skills.md` |
| Road to 60, coach, warm-up | `docs/dev/road.md` |
| Stats screens or a stat's definition | `docs/dev/stats.md` |
| Steps, weak facts, fatigue, report | `docs/dev/domain.md` |
| Finance | `docs/dev/finance.md` |
| Trick modes, lessons, Matrices, Taylor | `docs/dev/learn.md` |
| Learn decks, Probability | `docs/dev/decks.md`, `docs/decks.md` |
| Matrix reflexes | `docs/dev/linalg.md` |
| Accounts, sync | `docs/dev/sync.md` |

**Search, do not read whole** (large data or rarely needed in full): `js/proba-cards.js`, `js/linalg.js`,
`js/finance-templates.js`, `js/finance-sd*.js`, `js/decks/*.js`, `css/style.css`.

## Data model (localStorage `arithmeticTrainer.v1`, also the export format)

```js
{ schemaVersion: 3, seeded, presets: [], settings: { theme, countdown, stepOverride, negMark, lastExport, announced, custom, learnSquares, taylor, proba, matrix, finance,
                                                       coach: { hints, announced /*'mastered:<key>', 'mastered:accuracy:<day>', 'gate60'*/, multN } },
  rounds: [{ id, startedAt /*ISO*/, mode, linkedMode /*for EXTERNAL*/, settings: { duration, ops, ranges }, score,
             coach? /*{ block 1–6, test }: a Road to 60 session round*/, extra? /*true: finished after today's session was done*/,
             questions: [{ op /*add sub mul div iv tr mx fin cp ty pb*/, a, b /*mx: 4-arrays*/, cells? /*mx*/, type? /*iv, tr*/, answerText?, shown, answer, timeMs, wrongAttempts, unanswered?, correct?, skipped?, missed? /*old accuracy rounds*/, noPoint? /*accuracy round*/ }] /*, today?: { budget, block, kind }; interview: right, wrong, skipped, penalty*/ }] }
```

- `mode`: TABLES, WTABLES (weighted tables), P2, P3, NORMAL120, DRILL, INTERVIEW, CUSTOM, SQUARES, PERCENT, TRICKS, LEARN
  (one trick from the Learn tab, `settings.types = [type]`; `S.effMode` gives `LEARN-<type>`, `P.modeLabel` names it), MATRIX
  (Matrices tab, `settings: { lo, hi, duration: 60|120, custom? }`; `S.effMode` gives `MATRIX-m9_9-60` etc., m = minus), FINANCE
  (Finance tab, `settings: { kind: sprint|practice|intuition|mixed, duration?, fams?, cat?, diff?, only?, count? }`; `S.effMode` gives
  `FINANCE-sprint-120`, `FINANCE-practice`…; questions `{ op: 'fin', tpl, seed, fam, cat, shown, answer, given, correct, timeMs, wrongAttempts, skipped?, mc? }`), or EXTERNAL
  (scores typed in from zetamac.com, no questions; `linkedMode` says which mode they count as), R60 (a Road to 60 drill,
  `settings: { drill: comp|carry|borrow|cross|mult|acc, n? /*7 or [12, 8, 6]*/ }`; `S.effMode` gives `R60-borrow`, `R60-mult-7`,
  `R60-mult-12-8-6`, `R60-acc`; complements are `{ op: 'cp', type: c100|cten, a, b }`, answer b − a). Schema 2 (Road to 60) only
  added optional fields; `migrate` adds `settings.coach`. Schema 3 (day ends at 05:00): `migrate` runs `CO.tagExtras` once.
- A **session = one day, from 05:00 to 05:00 local** (`S.dayKey`, `DAY_START_HOUR`; by the clock, so DST nights are right).
  Session numbers count days with any round. Time of day (coach `timeOfDay`) stays on the clock.
- Rounds are immutable once saved and identified by `id`. Merge/sync rely on this.
- `ui.js` `save()` (`K.save`) is the single write funnel (it also notifies sync). Use it for any data change.

## Tests

```
npm ci                 # Playwright + Supabase client, dev only
npm test               # node --test: logic + sync pure functions (under 15 s)
npm run test:smoke     # Playwright, the @smoke journeys (under 2 min)
npm run test:e2e       # Playwright, everything (under 6 min); both use the installed Google Chrome
FULL=1 npm test        # every random seed (PowerShell: $env:FULL=1; npm test)
```

**When to run what**
- After each change: `npm test` and `npm run test:smoke`.
- **Before every merge**: the unit tests once with all seeds (`FULL=1 npm test`) and the full browser suite once
  (`npm run test:e2e`). Once each, not three times.
- Repeat runs only for a test that just failed or was just changed.

**What gets a test**
- A browser test is a real user journey (a screen or mode played end to end, import/export/reset, sync, old data, Today,
  keys, the one 390 px sweep in `hub.spec.js`). Logic (scoring, generators, levels, readiness, parsing, stats) is unit-tested.
- No tests of wording or exact layout, and no near-duplicates. One test per fixed bug, as a unit test when possible.
- Flaky: fix the cause or delete it. No retries. Tag a new journey `@smoke` if it is the only one for its tab or mode.
- Unit sweeps take their seeds from `tests/seeds.js`; bounds on how often a case appears use `atLeast`.

- E2E opens `index.html` from `file://` with a fake clock: `openApp` in `tests/e2e/helpers.js` installs
  `page.clock`, then `pauseAt`; advance with `tick` (`runFor`). Never `waitForTimeout` (that raced and was flaky).
- Pass `{ history: true }` to `openApp` to start with one zetamac session (from `tests/fixtures.js`).
- `sync.spec.js` serves the app on http://localhost:4173 (webServer in `playwright.config.js`) and
  mocks config.js, the CDN script and Supabase REST/auth with `page.route`.
- Locators: roles and labels first, `data-testid` only where needed (`feature-component-element`,
  e.g. `game-question`, `home-start-button`, `heatmap-cell-<view>-<r>-<c>`).
- Keep everything green before pushing; `main` deploys straight to production.

## Working conventions

- Match the surrounding code: ES5-style `var`/functions in `js/`, short comments where intent isn't obvious.
- New UI: reuse `pageHead`, `section`, `frow`, `facts`-style `<dl>`, `.notice`, `.row`, `.inline-form`
  from `AT.UI.kit`/`style.css`; check `docs/design-components.md` before inventing a component.
- Copy: second person, plain, sentence case; errors say how to fix; numbers as numerals.
- Any new keyboard shortcut needs a visible control and a line in the help dialog (`index.html`).
- Ask before deleting files or data, and before force-pushing.
