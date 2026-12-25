# Domain logic worth knowing

- **Steps:** P2 = Foundations (avg ≥ 18), P3 = Zetamac 60 s (≥ 25), P4 = Zetamac 120 s (≥ 60). Shown as Step 1–3 with these names (`STEPS[i].n`, `.name`); the P ids are stored, never shown. A session qualifies with ≥ 3 rounds of
  the step's mode; a step is done after 3 qualifying sessions in a row at or above the threshold.
- **Weak facts** (`Stats.factStats`): slowness = weighted median of time ÷ my median for that op ×
  (1 + wrong rate), attempts > 21 days old weigh 0.5. State machine ok → weak → improving → mastered.
  Facts are keyed by family for tables (7×8 and 8×7, and their divisions) and by band for P2 (`8x30s`).
- **Weighted tables:** 121 × cells + 121 ÷ cells, weight = clamp((median/ref)² × (1+wrong), 0.25, 6);
  unseen cells get the max weight. The facts view (Stats, `#stats/facts`) has a 12×12 heatmap with Combined / × / ÷ views.
- **Weak via a stall:** an attempt > 3× my op median (all rounds) and > 1.5 s in the last 2 days makes a fact weak
  (was a fixed 4 s; `froze` on the fact says it is the only reason). Replay mistakes (`Stats.mistakes`) uses the same stall rule. Fact labels name the pair (`3×8 = 24`); `familyText` is for advice.
- **Freeze:** answer > 3× the round median and > 1.5 s. Fatigue: last 3 rounds all ≥ 15% below first 3.
- **Report for Claude** (Log → "Copy report for Claude", `Progression.summary`): self-explanatory
  sectioned text (rules, every session, steps/trends, per-op speed, facts, grid, latest session, fatigue).
- **Net score** (`S.tally(round, penalty)`, no screen uses it yet): right − penalty × wrong by each question's final outcome
  (`S.outcome`: right, wrong, skipped, open). `skipped: true` on a question is valid for every round type; `round.score` is
  never recomputed. Accuracy elsewhere still uses `S.isWrong`, which also counts a corrected typo.
