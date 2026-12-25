# 103

**103 Mental Math**: a Zetamac-style mental-math trainer for quant interviews. Black and white, keyboard first.

**▶ Practise now: [arithmetictrainer.vercel.app](https://arithmetictrainer.vercel.app/)**

## Open it

- **Online:** open the link above. Nothing to install.
- **Offline:** download the repo and double-click `index.html`. No server, no internet.

## How your progress is saved

- **By default, in your browser.** Every round is saved automatically on your device (`localStorage`,
  key `arithmeticTrainer.v1`). Nothing is sent anywhere. Another browser or device starts empty.
- **Signed in (optional, published site only).** Settings → Account → enter your email, open the
  link you receive. Your rounds then sync to your account and appear on every device you sign in on.
  Sync is local first: you can keep playing offline and it catches up when you're back online.
- **Export JSON** is still there for a file you keep yourself. See [privacy.html](privacy.html).

## Back up your data

Settings (`S`) → **Export JSON** downloads `103-YYYY-MM-DD.json` (older backups named `arithmetic-trainer-…json` import the same way).
**Copy report for Claude** (same section) copies a text report of your rules, days and weak facts to paste into a chat.
**Import JSON** shows a preview ("142 rounds, 12 days") and lets you *Replace* everything
or *Merge* (rounds are matched by id, so merging the same file twice adds nothing).
If your last export is older than 7 days, the home screen shows a one-line reminder.

Clearing browser data deletes your history, so export regularly.

### Where your data lives

Every round is saved automatically on this computer, inside the browser's own storage
(`localStorage`), not inside this folder. Nothing is sent anywhere.

- Moving or renaming this folder is fine in Chrome and Edge: all local files share one storage there.
- Another browser, another browser profile or a private window starts empty. Export, then Import there.
- Firefox may tie storage to the exact file path, so export before moving the folder if you use it.

## Tabs

| Tab | Key | What it is |
|---|---|---|
| **Play** | `P` | Free play: Zetamac, Tables, Foundations, Interview sim, Custom. One round of anything, whenever you like. |
| **Today** | `T` | One session of 10, 20 or 30 minutes: a warm-up, your weakest skills, a review of what you missed, and once a week a test and a benchmark. |
| **Train** | `R` | One card per skill with a readiness score: Arithmetic, Numerical test, Probability and EV, Finance maths, Mental tricks. Sequences, Estimation and Market making are coming. |
| **Learn** | `L` | Lessons, Taylor expansions, decks, Matrix reflexes. |
| **Stats** | `S` | Readiness by skill, accuracy with penalties, then modes, days and rounds. |

## Modes

**Play**:

| # | Mode | What it's for |
|---|------|---------------|
| 1 | **Zetamac** `60 s \| 120 s` | All four operations, as zetamac.com. 120 s is the real benchmark (step 3), 60 s is step 2. The toggle (or `←` `→`) picks one and is remembered; each length keeps its own stats. |
| 2 | **Tables** `Not weighted \| Weighted` | ×÷ (2–12)×(2–12), 60 s. Weighted: every × fact and every ÷ (each direction on its own) comes up in proportion to (your median time on it)², so slow facts appear far more often; facts with no data count as slowest until seen. Starts not weighted; the choice is remembered. |
| 3 | **Foundations** | ×÷ (2–12)×(2–100), 60 s. One-digit × two-digit and big divisions (637 ÷ 7). |
| 4 | **Interview sim** (also in Train › Numerical test) | Optiver-style: 80 questions in 8 min. Integers, decimals, fractions, percentages, estimates. Type and press Enter (`0.5`, `.5`, `1/2` all accepted); Tab skips; +1 / −1 (penalty set in Settings) / 0. |
| 5 | **Custom** | Every Zetamac setting: operations, 4 ranges, 30/60/120/300 s. Save named presets. |

**Mental tricks** (Train › Mental tricks):

| Key | Mode | What it's for |
|---|------|---------------|
| 1 | **Squares** | 60 s of squares: 11² to 30² by heart, ending in 5 (65²), near 50 (47²), near 100 (97², 104²). Tab skips a question (no point; it counts as a miss in Review). |
| 2 | **% and fractions** | 60 s: percent of a number (15% of 80), swapped percentages (8% of 25 = 25% of 8), fractions as decimals (3 ÷ 8 = 0.375; `.375` works too), decimals as fractions (0.375 → 3/8) and adding or subtracting fractions (1/4 + 1/8 → 3/8). A fraction answer gets two boxes: type the numerator, and once it is right the cursor moves to the denominator; no Enter. Answers are in lowest terms (the screen says so under the boxes). Tab skips. |
| 3 | **Mixed tricks** | 60 s mixing the shortcuts: squares, × 11, × 25, products near 100 (97 × 96), difference of squares (47 × 53 = 50² − 3²). Tab skips. |
| K | **Combinatorics** | 60 s of factorials (3! to 10!) and n choose k (n 4 to 10, k 2 to n − 2): `7!`, `10 choose 3`. The answer goes in as soon as it is right; Tab skips. |
| X | **Matrices** | 2 × 2 matrix products (see below). |

The trick modes are training only: they don't count toward the steps. Each question records which trick it
trains (fact key `tr-sq5`, `tr-x11`…), so slow tricks show in the facts view, and a freeze shows the shortcut
worked on that exact question ("Ends in 5: 6 × 7 = 42, then 25 → 4225").

In Zetamac modes the answer is accepted the moment it's right; no Enter. A full-length wrong
value counts as one wrong attempt (Backspace and keep going). `Esc` aborts (not saved).

## Steps

| Step | Mode | Advance when |
|---|---|---|
| 1 | Foundations | day average ≥ 18 for 3 days in a row |
| 2 | Zetamac 60 s | day average ≥ 25 for 3 days in a row |
| 3 | Zetamac 120 s | day average ≥ 60 for 3 days in a row |

A day only counts if it has at least 3 rounds in that step's mode. A day runs until 5 a.m.: a round at 00:30 belongs to the evening before. (In the code and saved data a day of practice is called a session, and the steps keep their old ids P2, P3, P4.)
Rounds you enter from zetamac.com (Log screen) count too. Override the step in Settings.

## Road to 60 (key C)

A coach for one goal: 60 or more on Zetamac 120 s. Open **Road to 60** in the top bar and press **Enter** for today's session. The app runs it round by round and, after each round, says what comes next:

| Block | Rounds | What |
|---|---|---|
| 1 Warm-up | 1 | Tables (Weighted tables once you have passed the switch) |
| 2 Warm-up | 2 | Foundations |
| 3 Focus A | 3 | The drill for the family that loses the most time (or the accuracy round, below) |
| 4 Focus B | 3 | The drill for the next family |
| 5 Main | 4 | Zetamac 60 s |
| 6 Benchmark | 2 | Zetamac 120 s: your official score |

Every 7th session is a test day: the warm-up, then 4 benchmark rounds, no drills. After block 6 the page says **Done for today** with a summary; anything you play after that is saved as *extra* and never counts. Close the tab whenever you like: the session resumes where you were.

- **Categories.** Every + − × ÷ question gets one: + with or without carry, − with or without borrow, − from 100 or more, × and ÷ tables, and × and ÷ by each number 2–12 with the other factor over 12. Each has a target median (1.0 s for tables up to 2.4 s for big ×).
- **Gap to 60.** Your median per category (from Foundations, Speed and Zetamac 120 s, last 3 days, more if a category has under 15 answers), how often Normal asks each one, the estimated score this gives, the lost time per family, accuracy, and the top 5 categories by lost time ("− with borrow: 3.1 s vs 1.9 s target → costs ~4 points").
- **Families.** Lost time adds up in 3 families: + and − (with complements), × big (every × N) and ÷ big (every ÷ N). One × N is only about 2% of Normal's questions, so the families are compared, not single categories. For + and − the drill is its costliest category (cross-100, borrow or carry); for × big or ÷ big it is a × ÷ drill on that family's 3 worst multipliers (for example × ÷ by 12, 8 and 6).
- **Accuracy.** Time lost to wrong attempts, per category so hard questions don't count twice: how often you get it wrong × how much longer those answers take than clean ones (only categories with 5 wrong and 5 clean answers). When it costs more than the top family, Focus A is the **accuracy round**: Normal 60 s where a wrong digit loses the point; the question stays until you fix it and type the answer, so you learn to correct yourself and fast typing never spills into the next question. Accuracy leaves the pool after 3 sessions in a row under 8% wrong attempts and comes back above 12%.
- **Drills** (keys 1–6): Complements (37 → 100, and 237 → 240), Carry addition, Borrow subtraction, Cross-100 subtraction, × ÷ by one number, and the accuracy round. Complements are never picked for you any more: play them here. After 5 seconds on a question a grey line shows the method (never the answer); turn it off in Settings.
- **Milestones** 40 · 45 · 50 · 55 · 60: reached when your benchmark average is there 2 sessions in a row. 60 counts at 3 in a row.
- **Mastered.** A category at its target 3 sessions in a row stops being picked as a focus.
- Also on the page: benchmark by time of day, and your warm-up curve (Speed score by round of the day). The report has a Coach section.
- Every end screen of a + − × ÷ round lists answers that took over 8 seconds, with the method.

## Screens

The top bar has five tabs: **Play**, **Today**, **Train**, **Learn** and **Stats**. Road to 60 and Finance are inside Train. **Settings** is the gear at the top right, next to the light/dark toggle (`I`); Settings is `,`.
The site opens on **Today**. **Road to 60** is inside Train › Arithmetic; with no rounds yet it explains how a day works instead of showing empty numbers.

- **Play**: five rows. A click starts a mode (Custom opens its form); or choose with `1–5` or `↑ ↓` and press `Enter`.
- **End of round**: a summary first: score, vs your average over your last 7 days played (and the step threshold),
  median time vs usual, first-try accuracy, rank among all your rounds in that mode, and up to 3
  takeaways (personal best, the operation that cost you most, freezes, a slowdown, wrong attempts).
  Scroll for the details: seconds per question through the round, answers and median time per third
  of the clock, each operation vs your usual, time spread, freezes (over 3× your median, with a
  chunking hint), slowest questions, facts slower or faster than usual, and every question. Buttons
  and keys: `Enter` play again, `D` drill those slow questions, `A` today’s analysis, `H` home.
- **Learn** (`N`): one lesson per trick (the 14 behind Squares, % and fractions and Mixed tricks), in four groups, each with
  your status on it. A lesson (`#learn/x11`) gives the rule, why it works, 3 fresh worked examples and your numbers.
  `Enter` **practises**: 10 questions, no clock, nothing saved; a wrong answer or `Tab` shows the method under the box,
  then you type the answer to go on, and the end shows where you needed it. On **Squares 11–30** you can set your own practice
  range (From and To, 2 to 50, remembered); the timed round and Squares on Play stay 11² to 30², so your stats keep one meaning. `F` plays a **timed round**: 60 s of that
  trick, saved as mode `LEARN` and compared only with rounds of the same trick (shown as "Learn: × 11").
  **Taylor expansions** (`#learn/taylor`, under Calculus): 59 expansions in four tiers (basics at 0, composed and products,
  at a ≠ 0, asymptotics and quant), asked as 6-choice questions: the expansion of a function, the function behind an
  expansion, or an estimate to 4 decimals (off by default). The wrong choices come from the usual mistakes (a sign, k!
  against k, a sibling function, a wrong coefficient, a missing term, the wrong remainder). Settings on the page: tiers,
  question types, orders (2 to 7), names (ch, sh, th or cosh, sinh, tanh) and the sprint penalty. `Enter` **learns**: 20
  questions picked for you (new ones first, then weak ones); `1`–`6` answer, `H` shows the method first (it then counts as
  helped), and after each answer the full expansion and its method. `F` / `G` **sprint** 60 / 120 s: `1`–`6`, `Tab` skips,
  +1 right, −1 wrong (or 0 / −0.5), a review at the end. A wrong or helped answer in Learn comes back once, 3 to 5 questions later, as another question type or order. A grid
  shows each expansion: not seen, seen, weak, or mastered (your last 3 days on it, Learn and Sprint answers together, all
  right, no hint, median under 6 s). Saved as `LEARN` rounds ("Learn: Taylor sprint, 60 s" in Stats).
  **Probability** (`#learn/proba`): midterm revision cards for the probability course, in seven games: law cards,
  statements and hypotheses, which tool, true or false, formulas, the key step of a proof (6 choices at most, shuffled
  each time) and quick computations (type a number: `0.375`, `0,375`, `3/8`, `2e-3`). The cards are data in
  `js/proba-cards.js` (format at the top of that file; `npm test` validates it, and the app skips a bad card with a
  console warning). The page has a scope switch (lectures 1–4, the midterm, or 1–6), a "Show complements" switch,
  a game filter, lecture chips and a progress table (mastered / total per lecture and game: click a cell to learn
  those cards). `L` **learns** (untimed: new cards in the order of the course, then the weak ones; `1`–`6`, or `T` / `F`
  for true or false, `H` hint: the card's own, else half of the wrong choices go; `Enter` for the next, after the
  explanation; a miss or a hinted answer comes back once, 3 to 5 cards later; a stop every 25 cards). `S` / `Shift S`
  **sprint** 60 / 120 s: no feedback, +1 right, minus the Taylor penalty for a wrong answer, `Tab` skips, then every miss
  with its explanation. A card is mastered when, over your last 3 days of practice, it has at least 2 answers, all
  right, none with a hint, with a median time under its target (8 s laws and true or false, 10 s formulas, 12 s
  statements, 15 s tools and proofs, 40 s computations). "Copy cheat-sheet list" puts the cards you miss on the
  clipboard as Markdown. Saved as `LEARN` rounds (`proba-learn`, `proba-sprint-60`, `proba-sprint-120`), which Stats
  ignores: they count as revision, not as mental-math practice.
  **Matrix reflexes** (Learn › Linear algebra, `#learn/linalg`): one drill per method of the LA2 Foundations sheet, 33 drills
  grouped under its 14 sections (matrix of a map and products · kernel, rank and a basis of Ker · P(A) · minimal polynomial ·
  eigenvalues (2×2 from tr and det, tr and det, triangular and block, row sums, [[a, b], [b, a]]) · eigenvectors and eigenspaces
  · diagonalisable? · P and D · powers (Aⁿ and aₙA + bₙI) · inverse from a polynomial · Bézout, the kernel lemma and
  symmetric + antisymmetric · χ_A of 3×3 and block matrices, tr and det from χ, similar matrices · Cayley–Hamilton: Aⁿ for any 2×2, a 3×3
  inverse, candidates for P_A · multiplicities m and g, split over R and over C). Each section shows **the trick** in a few lines; each drill is a toggle (all on = mixed).
  - **Learn (no clock, `Enter`)**: one question at a time, nothing counts down. **`H` shows the methods for this very
    question, best one first** (the first is tagged "best here", each line carries this question's numbers); the question then
    counts as helped. After every answer: the answer, a one-line reason and the methods (open after a miss, folded after a
    right answer). `Enter` next, `Esc` finishes. The weakest drills come up more often.
  - **Sprint (60 s `F`, 120 s `G`)**: speed only. A right answer is taken at once and the next one comes; a wrong `Enter` shows
    the answer and the reason; `Tab` skips. The methods of each miss are listed on the end screen.
  - **Exam chain (`C`)**: the sheet repeats the same matrix from one section to the next, so an exam exercise is a chain: tr and
    det → eigenvalues → an eigenvector of each → diagonalisable? → P and D → Aⁿ → A⁻¹ (or, for a Jordan block: eigenvalue → E_λ →
    dim → not diagonalisable → P_A → an entry of Aⁿ; or, on a non-triangular 3×3 with a double eigenvalue: χ → eigenvalues → (m, g) →
    diagonalisable? → P_A). Each step is a normal question with `H` and the methods, and shows what
    you found so far on that matrix. A new matrix follows each finished chain.
  - **Method sheet (`M`, `#learn/linalg/method`)**: the 14 boxes with one worked example each, printable.
  - **Drill my 5 weakest (`W`)** and **Replay my misses (`R`)**: Learn on the 5 drills that need work most (not seen, then least
    often right first try and slowest against the target), or on the exact questions you missed and have not answered right since
    (oldest first; it ends after the last one).
  Each drill has a **target time** (10 to 50 s); the table shows the share of answers within it and a **state**: not seen, weak
  (under 70% right first try over the last 10), learning, or mastered (over the last 3 days with answers on it: at least 3, all
  right without `H`, median time within the target). Typed polynomials (χ_A and P_A) take `x^2-7x+10`, `(x-2)(x-5)`, `X²−7X+10`:
  they are compared with the true polynomial at 8 points.
  The **Linear algebra II, theory** deck (Learn › Linear algebra II, `#learn/la2`, 71 cards in 8 chapters) covers the definitions,
  tests and theorems behind the drills (kernel lemma, Test A and B, Cayley–Hamilton, rank–nullity…).
  Matrices are drawn large with round brackets. Type the answer: eigenvalues in any order (comma or space), a vector (any
  non-zero multiple of a kernel or eigenvector is right), fractions as `1/2` or `0.5`, `Y` / `N`, `1`–`4`, or `n` for "not an
  eigenvector". Saved as one `LEARN` round (`linalg-learn`, `linalg-sprint-60`, `-120`), questions as op `la` (with `hinted`
  when `H` was used; the page counts only answers right without the methods as "right first try"). The page shows per drill the
  number answered, right first try and average time, and the best sprint score. Every question reopens from its code at
  `#learn/linalg/q/<drill>/<seed>`. Every answer is verified in code (`tests/linalg.test.js`, `tests/linalg-methods.test.js`
  recompute each drill by independent routes on 1,500 to 2,000 seeds).
  **More decks** (Learn › Analysis: Series & limits, Trigonometry, Calculus, and Differential equations): the same lesson on another subject.
  Each deck is one data file in `js/decks/` (format and how to add one: `docs/decks.md`), with its own chapters, progress
  table, Learn, Sprint, mastery, cheat sheet and report section. Cards can show **graphs**: under the prompt, as the
  choices (press 1–4 to pick a graph), and after the answer; a deck can have a **Graph sheet** (`G`) of reference graphs to
  revise. In Quick compute you can type an **exact value** instead of a decimal: `pi/3`, `sqrt(3)/2`, `e^6`, `2pi`.
  **Fractions by heart** (`#learn/fractions`): all 49 fractions with a denominator up to 12, plus 1/16, 3/16, 1/20 and 1/25,
  both ways: 3/7 → type the decimal; 0.429… → type 3/7 in the two boxes. Repeating decimals take 3 places, rounded
  or cut off (2/3: 0.667 or 0.666); a decimal with … repeats. A grid shows every pair: grey = not seen yet,
  inverted = slow or often wrong. Practice and timed rounds pick slow and unseen pairs more often (the weighted-tables
  formula), and the method uses the patterns (ninths, elevenths, sevenths, multiples of 1/d).
- **Matrices** (`X`): 2 × 2 matrix products. Choose the entries (ℤ, integers, or ℕ, natural numbers), the range
  (−9 to 9 by default, −12 to 12, or **Custom**: your own From and To, between −99 and 99) and the length (60 or 120 s);
  the choice is remembered. A round shows A × B and four answer boxes:
  `Space` goes to the next box (row by row, wrapping), the arrows move anywhere in the grid, and the next matrix comes
  as soon as all four entries are right. `Enter` outlines the wrong entries (until you edit them), `Tab` skips, `Esc` stops.
  Each combination of options counts as its own mode ("Matrices, −9 to 9, 60 s") in Log, Progress and the report,
  so scores are only compared with rounds of the same kind. Saved as mode `MATRIX`, questions as op `mx`.
- **Finance** (`Q`): mental math and finance intuition for quant-finance interviews. 112 calculation templates
  (arithmetic, quant mental math such as percentages, squares, roots, logs, compounding, expected value and
  probability, and finance: units and basis points, FX, rates, bonds, equities, options, derivatives, risk, bank ratios,
  operations, macro, volatility, banks and ALM, VaR and ES, liquidity, statistics) and 78 concept questions. Every one has a
  target time (5 to 60 s), a legend for each symbol, a shortcut and its typical mistakes.
  Choose a mode, the families, a topic and a difficulty; the choice is remembered.
  - **Sprint**: timed (60, 120 or 180 s), typed answers. An answer is taken as soon as the typed value equals the
    answer shown (exact, rounded or estimate); a close estimate ("approximately, within 0.5%") takes `Enter`. The unit is
    beside the box and how to answer is under it. `%`, `bp`, `k`, `m` and `bn` suffixes (read in the unit of the answer:
    `2.5bn`, `32.9k` for k€), commas as decimal points, spaces, a leading − and `a/b` fractions (probability) are understood. `Tab` skips, `Esc` stops.
    **Pause and learn** (`H`, or the button under the box): the clock stops and you see the teaching card (below). `Enter` brings the question back; type the answer to go on (no point for that one). After a wrong `Enter`
    the line under the box reminds you. The end screen counts the questions you paused on.
  - **Practice**: untimed, on the page. After each answer: right or not, the answer, your time against the target
    (`12.4 s / target 15 s`, bold when over), the formula (drawn as real maths), the steps and why. After a wrong answer, the
    **teaching card**: the question, the formula large, a legend table (symbol, what it is, its value here), the substitution
    with the answer highlighted, the shortcut and **Your mistake**: a tag detected from what you typed (Unit or scale, Ratio
    upside down, Currency direction, Wrong formula, Sign, Arithmetic slip, Too slow) with the usual-mistake text. `1–7` corrects the
    tag before the round is saved. The card also opens on `H` in a sprint and from every question of an end screen.
    `Enter` next, `S` try a new one, `C` the related calculation (after a concept question), `Esc` done.
    Answer by typing or by picking from 4 (the wrong options are typical mistakes: forgetting √t, 1.96 for 99%, a sign…).
    "My 5 weakest" draws only your weakest question types.
  - **Intuition**: the concept questions only, keys `1–4`.
  - **Interview mix**: 20 questions from every family, getting harder, then your score per topic.
  Weaker and slower question types come up more often in Practice and the mix (weight = 1 + 2 × wrong rate + slowness + the
  share over target, + 0.5 when the latest miss carried a tag). The page shows your best sprint, one row per topic (accuracy,
  median time against target, top mistakes; weakest first), your three most common mistakes, sprint scores over time and your
  5 weakest. The **Method sheet** (`M`, `#finance/method`) is one printable card per question type of a topic: formula,
  legend, shortcut, usual mistake, worked example. Numbers of 10 000 or more are shown with thin spaces on the card, in the
  feedback line and on the Method sheet, never in the answer box or in saved data. Every question can be reopened from its code:
  `#finance/q/<template>/<seed>`. Saved as mode `FINANCE` (`settings.kind` = sprint, practice, intuition or mixed),
  questions as op `fin` with their template and seed; Log and the report show them.
- **Facts** (in Stats, `R`, `#stats/facts`): tables heatmap (white = fast, black = slow) with three views, switched by the buttons next to the title or `V`: *Combined* (× and ÷ together), *Multiplication*, and *Division* (row = divide by, column = answer, so 56 ÷ 7 and 56 ÷ 8 are separate cells). Plus a sortable table of every fact key; `M` replays mistakes (wrong, or over 3× your median for that operation and over 1.5 s; last 3 days), `W` plays weighted tables.
- **Stats** (`A`), three levels; `Esc` goes back one.
  - **Overview** (`#stats`), one screen: your **benchmark** (the mean of your last 3 complete Road to 60 sessions, block 6;
    before your first session, your Zetamac 120 s days of the last 7), its arrow against the 7 days before and a one-line
    trend (improving, plateau for N days, or not enough data), the milestone bar 40 to 60, three tiles (Zetamac 60 s,
    Foundations, Accuracy: last 7 days, with arrows), **what costs you most** (Road to 60's top 3, each opens it), the last
    28 days and your streak. Every number shows its definition on hover or keyboard focus. `D` opens the detail.
  - **One mode** (`#stats/mode/<mode>`): the Zetamac modes always shown; Road to 60 drills and the other modes in groups
    (collapsed; matrices, Finance, Learn and × ÷ mixes are one entry each with a select). Tiles (last 7 days, best of all
    time with its day, trend per practice day), the progress chart (goal line 18 / 25 / 60 on the step modes; a click or
    Enter on a day opens it), the calendar, and details on demand: time per operation (medians, last 7 days against before),
    round of the day (Road to 60 session rounds left out: the plan sets their order), Road to 60 categories (Foundations,
    Zetamac 60 s and 120 s) and weak facts. Zetamac 120 s counts every 120 s round; **Benchmark only** keeps block 6.
    **Add scores from zetamac.com** is at the bottom.
  - **One day** (`#stats/day/<date>`; `E` opens today, `A` on any end screen opens that day): scores (each opens its round,
    × deletes one), median time against your usual, first-try accuracy, pace, fatigue, the 5 slowest or wrong questions;
    `←` `→` move between days. **One round** (`#stats/round/<id>`): its end-screen analysis, as it read then.
  - Old links (`#session/…`, `#log`, `#stats/progress`, `#stats/<mode>[/<date>]`) still work.
- **Settings**: theme, countdown, step override, interview penalty, export/import, reset.

## Keys

`T` today · `P` train · `L` learn · `S` stats · `,` settings · `I` light or dark · `C` Road to 60 · `X` matrices · `Q` finance · `R` facts · `E` `G` `L` open the Today, Progress or Log section · `?` help.
Play: `1–5` or `↑ ↓` select, `← →` toggle, `Enter`/`Space` start. Lesson: `Enter` practise, `F` timed round; in practice `Tab` shows the method.
Road to 60: `Enter` start or continue today's session (once done: an extra round), `1–6` drills (6: accuracy round).
Matrices: `Enter` start; in a round `Space` next entry, arrows move, `Enter` outline wrong entries, `Tab` skip.
Finance: `Enter` start; sprint `H` pause and learn (`Enter` back), `Enter` checks a close answer, `Tab` skips; practice `Enter` check then next, `1–4` choose, `S` try a new one, `1–7` correct the mistake type (after a miss), `C` related calculation, `Esc` done; `M` Method sheet.

## Adding a finance template

Templates live in `js/finance-templates.js` (the first 57), `js/finance-sd1.js` and `js/finance-sd2.js` (the Superday ones,
with their teaching data in the same call) and register with `F.register({...})` or, with a legend, `F.define({...})`
(fields documented at the top of `js/finance-core.js`). The older ones' legend, shortcut, target and pitfalls are in
`js/finance-meta.js`. A new template written like the Superday ones:

- `F.define({ id, family, category, level, target, unit, dp, tol, params, valid, prompt, answer, steps, formula, tex,
  shortcut, legend: [[symbol (TeX), what it is, here(p)]], pitfalls: [{ tag, text, value(p), applies?(p) }], example: { p, answer } })`.
  `target` is the seconds a prepared person needs (5 to 60). A pitfall's `value` is the wrong answer that mistake gives; it
  doubles as a wrong option and as the error-tag detector's pattern, and a draw is rejected when it would fall within twice
  the tolerance of the right answer. `example` is the worked example from the spec and is a unit test.
- Tests: `tests/finance-superday.test.js` runs every new template (example, 1,000 seeds finite, pitfalls clear of the
  answer, legend completeness: every symbol of the formula must have a row); `tests/tex.test.js` checks the maths.
  The steps below still apply to a template registered with `F.register`.

1. Give it a stable `id` (`fin.bond.price.3y`), a `family` (`arith`, `quant`, `fin`), a `category` (the topic shown
   on the page), a `difficulty` (1 one formula, round numbers; 2 a constant or two steps; 3 multi-step or a trap).
2. `params(rng)` draws the inputs from grids with `F.pick`, `F.int`, `F.grid` (realistic, mentally computable values);
   `valid(p)` rejects silly draws. Choose the answer first when it should be a clean number.
3. `prompt(p)`, `answer(p)` (the exact value), `unit` and `dp` (decimals shown), `tol(p)` if not "rounded to dp"
   (`exact`, `abs`, `rel`: relative tolerances need Enter in a sprint and say "approximately").
4. `distractors(p)`: plausible mistakes computed from the same inputs (the engine drops any within tolerance).
   `steps(p)`: the formula with the numbers substituted and the intermediate results. Put every formula, letter or symbol
   between `$…$` in the same LaTeX subset (`'Discount: $\\text{PV} = \\frac{C}{(1 + r)^t}$.'`), in prompts, steps and `why`
   too; plain prose and plain numbers stay outside. `formula` (plain text, used in the
   report); `why`. Add the same formula in LaTeX style to the `TEX` map at the end of the file (`\frac{C}{(1 + r)^t}`,
   `\sigma_{\text{day}}\sqrt{252}`…): `js/tex.js` draws it as real maths with the browser's MathML. The supported subset is
   listed at the top of `js/tex.js`; anything else fails the tests (`tests/tex.test.js`) and would show the plain formula.
5. Add an independent reference in `tests/finance.test.js` (`REF`): a `check` of the grids and the `answer`
   written separately. `npm test` runs it on 1,000 seeds; `npm run samples -- <id>` prints examples to read.

Concept questions go in `js/finance-bank.js`: the right option first (the engine shuffles), a 2–4 sentence explanation,
and optionally the id of the calculation to practise next.

## How weak facts are found

Each question maps to fact keys: `7x8` for tables (× and ÷ share it), `8x30s` and `8x36` for larger
×÷, and `add-carry`, `sub-borrow`, `add-2d+2d`… for + and −.
Slowness = median of (time ÷ your median for that operation) × (1 + wrong rate). Attempts older
than 21 days count half. A fact is **weak** with slowness ≥ 1.5 over ≥ 3 attempts, or a stall in the last 2 days:
an attempt over 3× your median for that operation (and over 1.5 s), so the bar follows your own pace.
The facts view says "after a freeze" when that stall is the only reason. After a good day (every attempt at or under your median) it is
**improving**. After 3 good days it is **mastered**. A bad day sends it back to weak.

## Develop

Clone the repo and open `index.html`: there is no build step and the app has no dependencies.

- Progress lives in each person's browser (or their account), never in the repo. Each clone starts
  empty. Sign-in only works over http(s), not from `file://`.
- Never commit an export: it is your personal history. `.gitignore` skips `103-*.json` and the older `arithmetic-trainer-*.json`.
- Tests need Node 18+ and Google Chrome. `npm ci` installs the exact Playwright and Supabase client
  versions from `package-lock.json` (the app itself loads the client from jsDelivr with an integrity
  hash; tests serve the same file). `node_modules/` and `test-results/` are not committed.
- Upgrading the Supabase client: change the version and `CLIENT_SRI` in `js/sync.js` and in `package.json` together.
- Keep classic `<script>` tags (no ES modules, no bundler) so double-clicking `index.html` keeps working.

## Deploy (GitHub → Vercel, accounts with Supabase)

The site is static: Vercel serves the repo as is. `vercel.json` sets security headers and
`.vercelignore` keeps tests, docs and `package.json` out of the deploy (so nothing is installed).

1. **Vercel:** Add New → Project → import the GitHub repo. Framework preset *Other*, no build
   command, output directory `.` (already set by `vercel.json`). Every push to `main` deploys;
   every pull request gets its own preview URL.
2. **Put the link where people find it:** the URL at the top of this README; set it in
   the GitHub repo's *About → Website* box.

Accounts are optional. Without step 3–5 the site works exactly the same, without the Account section.

3. **Supabase:** create a project (free tier). SQL Editor → paste [`supabase/schema.sql`](supabase/schema.sql) → Run.
   It creates the `rounds` and `profiles` tables, row-level security (each account sees only its
   own rows), and the `delete_my_account` function.
4. **Auth settings:** Authentication → Sign In / Providers → Email enabled. Authentication → URL
   Configuration → *Site URL* = your Vercel URL; *Redirect URLs* = `https://arithmetictrainer.vercel.app/**`
   and `https://*-YOUR-TEAM.vercel.app/**` (previews).
5. **Connect the app:** Project Settings → API → copy the project URL and the anon (publishable)
   key into [`js/config.js`](js/config.js), commit, push. Both values are public by design.

Before sharing widely: Supabase's built-in email sender only allows a few sign-in emails per hour.
Set up custom SMTP (Authentication → Emails → SMTP, for example with Resend's free tier).

## Tests

Logic (generator, stats, progression, storage) is plain JS with no DOM:

```
node --test
```

End-to-end tests drive the real page in your installed Google Chrome with Playwright. Time is
mocked (`page.clock`), so a 60-second round runs in milliseconds. They are a development tool only:
the app itself has no dependencies and `node_modules` is not part of it.

```
npm ci
npm run test:e2e
```

They cover: auto-accept, wrong-attempt counting, time-up saving, Esc, Enter to replay, Interview
scoring, the home hero, the facts views and their URLs, Session deep links and `A`, Stats sections and old links, the skip link,
help, Learn (lessons, practice with the method on a miss, timed rounds saved as LEARN), Matrices, Finance (sprint auto-accept and
estimates, practice with worked answers, seed links, intuition keys, the interview mix, saving on leave, progress), zetamac.com entry, export → reset → import, and account sync against a fake Supabase
(served over http by `tests/e2e/server.js`): first sign-in merge, push, tombstones, pull.

## Design docs

`docs/design.md` (tokens), `docs/design-guidelines.md` (accessibility, copy, do’s and don’ts) and
`docs/design-components.md` (every component) describe the black-and-white system. Copy is sentence
case, second person and plain; numbers are monospace with tabular figures.

## Files

`js/generator.js` questions · `js/finance-core.js` `js/finance-templates.js` `js/finance-sd1.js` `js/finance-sd2.js` `js/finance-meta.js` `js/finance-tags.js` `js/finance-teach.js` `js/finance-bank.js` Finance engine, templates, teaching data, error tags, card and Method sheet, concept questions · `js/finance-ui.js` Finance tab · `js/tex.js` LaTeX-subset formulas to MathML · `tools/finance-samples.js` sample printer (`npm run samples`, not deployed) · `js/lessons.js` Learn texts · `js/stats.js` sessions and weak facts · `js/progression.js` steps and summary ·
`js/storage.js` save/load/export/import · `js/sync.js` account sync · `js/config.js` Supabase keys · `js/game.js` play loop · `js/charts.js` SVG · `js/ui.js` screens ·
`js/app.js` bootstrap; `tests/` logic tests, `tests/e2e/` browser tests. Classic `<script>` tags on one global `window.AT` (ES modules fail on `file://`).

## License

MIT, see [LICENSE](LICENSE).
