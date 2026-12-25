# Matrix reflexes

Item numbers are the ones used across these notes.

31. Learn › Matrix reflexes (owner's request for the Linear Algebra II midterm), `js/linalg.js` + `js/linalg-ui.js`, route `#learn/linalg`.
    - Built like the Taylor lesson: a Learn-menu entry (section "Linear algebra"), no top-bar tab, no schema bump
      (`settings.linalg = { drills, duration }`, `linalg: null` in the defaults). Saved as one `LEARN` round, `settings.lesson`
      'linalg-learn' (untimed) | 'linalg-sprint-60' | 'linalg-sprint-120', questions
      `{ op: 'la', drill, seed, shown, answer, given, correct, timeMs, wrongAttempts, hinted?, skipped? }`; `G.factKeys` gives [] for `la`;
      `logModes()` lists the modes, `P.modeLabel` names them ("Learn: Matrix reflexes", "… 60 s").
    - **One drill per method of `~/Downloads/LA2_Foundations.pdf` (22 drills, 11 sections, `SECTIONS` in linalg.js holds the
      boxes condensed).** `linalg.js` is pure: exact integer tools (cofactor determinant, fraction-free rank, characteristic
      polynomial, integer roots, Jordan structure from the ranks of (A − λI)^k), exact fractions `[n, d]` and `nullBasis`
      (RREF, free variable = 1), the generators, `make(drill, seed)` (same question every time; each generator re-checks its own
      answer), `parse` / `check`, `stats`. Answer kinds: nums (any order), ordered, num, lam (number or n), rats (fractions in
      order), vec (any non-zero multiple of a kernel/eigenvector, via `q.test`), yn, choice. Entries −5..9 (3×3 trace/det −3..5).
    - **Every question carries `methods`, best first for that very draw** (what `H` shows), and `trick`: the generator knows its
      case (triangular? row-sum? n distinct eigenvalues? rank 1? n = 2?) and orders the methods accordingly, with the question's
      numbers in each line. `tests/linalg-methods.test.js` pins the first method for hand-picked cases and reproduces the
      sheet's own answers (Ex 2.1, 5.1, 7.2, 9.4, 10.1, 11.1).
    - **Learn is untimed** (no timer element; `H` reveals the methods panel without a redraw so a half-typed answer survives;
      the answer is taken the moment it is right, then a result view with the reason and the methods; Enter goes on); weak drills
      weighted by 1 + 2 × the share not right first try (unseen 3). `hinted` answers are right but not "right first try".
      Sprints keep pure speed (no `H`; the methods of misses appear on the end screen). A wrong Enter in either shows the reason.
    - Matrices are CSS grids (`.la-m`, round brackets from the left/right borders), not LaTeX (tex.js has no environments).
    - Tests: `tests/linalg.test.js` and `tests/linalg-methods.test.js` recompute every drill by routes that do not use the engine
      (permutation determinants, rank from minors, Faddeev–LeVerrier, "which products of A − λI vanish", formulas parsed back out
      of the prompt, exact fractions); `tests/e2e/linalg.spec.js` covers the 11 sections and tricks, Learn with no clock (a 10-minute
      jump), `H` and the saved `hinted`, a mixed sprint over every kind of drill, a wrong answer with its reason and methods,
      saving, Stats labels, and light/dark at 390 and 1100 px.

32. Matrix reflexes v2 (the batch proposed after item 31): method sheet, exam chains, typed polynomials, mastery, theory deck.
    - **Method sheet** `#learn/linalg/method` (key M): `SECTIONS[i].example` (the sheet's own worked exercises) + the trick, printable
      (the `.mcard` / `@media print` styles shared with Finance's method sheet).
    - **Exam chains** (`LA.chain(seed)`, key C, `settings.lesson` 'linalg-chain'): one matrix, 8 steps (diagonalisable) or 6 (Jordan
      block), each a question like the others with `methods` and `q.chain = { step, of, known }` (what the earlier steps found, shown
      as "So far on this matrix"). Questions are `{ drill: 'chain', seed, step }` and rebuild with `LA.make('chain', seed, step)`.
      Not a toggle: stats keep them in `st.drill.chain`, apart from the 24 drills.
    - **Typed polynomials**: answer kind `poly` (`charpoly` §5, `minpolytype` §4). `polyFn` turns the text into a function with
      `Expr.fnOf` (X, ², ³, −, products); right when it equals the true polynomial at 8 integer points. 24 drills now.
    - **Mastery**: `LA.TARGET[drill]` seconds; `LA.stats` adds `within` / `target`; `LA.states(rounds, dayKey)` gives unseen / weak /
      learning / mastered (last 3 days with answers, ≥ 3, all clean, median within target); `LA.weakest(rounds, k)` and
      `LA.misses(rounds, limit)` feed the two buttons (key W, R). A replay session has `queue` (the missed questions as they were),
      ends when it is empty, saved `settings.replay`; the weakest session saves `settings.focus` and leaves the toggles alone.
    - **Theory deck** `js/decks/la2.js` (id `la2`, prefix `LA`, section "Linear algebra II", 59 cards, 7 chapters), through the deck
      engine: definitions, Test A / B, Cayley–Hamilton, kernel lemma, rank–nullity. Card text is data (docs/decks.md).
    - Tests: `tests/linalg-chain.test.js`, `linalg-poly.test.js` (Faddeev–LeVerrier, minimal polynomial from which products of
      A − λI vanish), `linalg-mastery.test.js`; e2e `linalg-chain.spec.js`, `linalg-practice.spec.js`, `la2-deck.spec.js`.

33. Matrix reflexes v3: sections 12–14 of the updated LA2_Foundations.pdf (χ_A, Cayley–Hamilton, multiplicities).
    - `SECTIONS` is 14 (tricks and a worked example each, from the sheet's answers); 33 drills. New: `chi3`, `chiblock`, `chicoef`,
      `similar` (§12), `chred`, `inv3`, `ncand` (§13), `mult`, `splitfield` (§14). `chi3`/`chiblock` are typed polynomials (`poly`).
    - What the first 24 lacked: matrices whose eigenvalues cannot be read off. `chred` reduces Aⁿ with A² = tr·A − det·I for ANY
      2×2 (irrational roots allowed); `splitfield` decides split over R / diagonalisable over R and C from the cubic discriminant
      (`cubicDisc`, `classify`) and, for a repeated root, the ranks; `mult` builds non-triangular 3×3 with a known Jordan structure by
      `conj` (P J P⁻¹ with unimodular integer P, entries kept in −9..9). `charPolyN` is Faddeev–LeVerrier for any n.
    - A third exam chain: a non-triangular 3×3 with a double eigenvalue (5 steps: χ, eigenvalues, (m, g), diagonalisable?, P_A).
    - Theory deck: chapter 8 (12 cards: the forbidden "χ_A(A) = det(AI − A)", χ of block matrices, χ(0) = (−1)ⁿ det, similar matrices
      and the false converse, candidates for P_A, reducing powers, g ≤ m, the split-field criterion); 71 cards.
    - Tests: `tests/linalg-s12.test.js` (independent: Faddeev–LeVerrier, minors, discriminant, exact fractions), `linalg-chain3.test.js`.
