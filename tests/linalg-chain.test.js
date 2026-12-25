// Exam chains (one matrix, the sheet's whole sequence) and the method sheet's worked examples. Every step is recomputed
// here from the matrix alone, by routes that do not use the engine.
const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../js/linalg.js');

const { seeds,  atLeast } = require('./seeds.js');
const SEEDS = seeds(1000);
const mm = (A, B) => A.map((r) => B[0].map((_, j) => r.reduce((s, x, k) => s + x * B[k][j], 0)));
const mv = (A, v) => A.map((r) => r.reduce((s, x, k) => s + x * v[k], 0));
const I2 = [[1, 0], [0, 1]];
const sub = (A, l) => A.map((r, i) => r.map((x, j) => x - (i === j ? l : 0)));
const isZero = (M) => M.every((r) => r.every((x) => x === 0));
const mat = (q, n) => q.mats.find((m) => m.name === n).rows;
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));

test('a chain is 8 steps (diagonalisable), 6 (a Jordan block) or 5 (a 3×3 with a double eigenvalue), every step carries methods and what the earlier steps found', () => {
  const sizes = { 8: 0, 6: 0, 5: 0 };
  for (const s of SEEDS) {
    const steps = L.chain(s); sizes[steps.length]++;
    assert.ok([8, 6, 5].includes(steps.length));
    steps.forEach((q, k) => {
      assert.equal(q.drill, 'chain'); assert.equal(q.seed, s); assert.equal(q.chain.step, k); assert.equal(q.chain.of, steps.length);
      assert.ok(q.methods.length >= 1 && q.trick && q.reason && q.shown && q.answerText);
      assert.equal(q.chain.known.length, Math.min(k, q.chain.known.length)); if (k > 0) assert.ok(q.chain.known.length >= 1 && q.chain.known.length <= k);
      assert.deepEqual(JSON.parse(JSON.stringify(L.make('chain', s, k).answer)), JSON.parse(JSON.stringify(q.answer)));   // rebuilds from (chain, seed, step)
      assert.ok(L.check(q, q.kind === 'poly' ? q.answerText : q.kind === 'rats' ? q.answer.map((r) => r[0] + '/' + r[1]).join(' ') : q.kind === 'yn' ? q.answer : q.kind === 'choice' ? String(q.answer + 1) : q.kind === 'lam' ? q.answer.join(' ') : q.answer.join(' ')).ok, 'chain ' + s + ' step ' + k);
    });
    for (let k = 1; k < steps.length; k++) assert.ok(steps[k].chain.known.length >= steps[k - 1].chain.known.length);   // what is known only grows
  }
  assert.ok(sizes[8] > atLeast(350) && sizes[6] > atLeast(150) && sizes[5] > atLeast(150), JSON.stringify(sizes));
});

test('the diagonalisable chain: every step is right for the matrix', () => {
  let seen = 0;
  for (const s of SEEDS) {
    const st = L.chain(s); if (st.length !== 8) continue; seen++;
    const A = mat(st[0], 'A'), tr = A[0][0] + A[1][1], dt = A[0][0] * A[1][1] - A[0][1] * A[1][0];
    assert.deepEqual(st[0].answer, [tr + 0, dt + 0]);
    const [r, t] = st[1].answer; assert.equal(r + t, tr); assert.equal(r * t + 0, dt + 0); assert.ok(r < t);
    [[st[2], r], [st[3], t]].forEach(([q, lam]) => { const v = q.answer; assert.deepEqual(mv(A, v), v.map((x) => lam * x + 0)); assert.ok(v.some((x) => x !== 0)); assert.ok(L.check(q, v.map((x) => 2 * x).join(' ')).ok); assert.ok(!L.check(q, '0 0').ok); });
    assert.equal(st[4].answer, 'y');
    const P = mat(st[5], 'P'), [d1, d2] = st[5].answer; assert.deepEqual(mv(A, P.map((row) => row[0])), P.map((row) => d1 * row[0] + 0)); assert.deepEqual(mv(A, P.map((row) => row[1])), P.map((row) => d2 * row[1] + 0));
    const n = Number(/n = (\d)/.exec(st[6].prompt)[1]); let An = I2; for (let i = 0; i < n; i++) An = mm(An, A);
    const [a, b] = st[6].answer; assert.deepEqual(An, A.map((row, i) => row.map((x, j) => a * x + (i === j ? b : 0))));
    if (dt !== 0) { const adj = [[A[1][1], -A[0][1]], [-A[1][0], A[0][0]]], [, i, j] = /Entry \((\d), (\d)\)/.exec(st[7].prompt), g = gcd(adj[i - 1][j - 1], dt), nu = adj[i - 1][j - 1] / g, de = dt / g; assert.deepEqual(st[7].answer[0], de < 0 ? [-nu + 0, -de] : [nu + 0, de]); }
    else assert.equal(st[7].answer, 'n');
    assert.ok(st[7].chain.known.some((k) => /^A\^\d = /.test(k)) && st[7].chain.known.some((k) => /^P = /.test(k)));   // the later steps see the earlier results
  }
  assert.ok(seen > atLeast(350));
});

test('the Jordan chain: one eigenvalue, dim E = 1, not diagonalisable, P_A = (X − a)², an entry of Aⁿ', () => {
  let seen = 0;
  for (const s of SEEDS) {
    const st = L.chain(s); if (st.length !== 6) continue; seen++;
    const A = mat(st[0], 'A'), a = A[0][0]; assert.equal(A[1][1], a); assert.equal(A[1][0], 0);
    assert.deepEqual(st[0].answer, [a, a]);
    const v = st[1].answer; assert.deepEqual(mv(A, v), v.map((x) => a * x + 0));
    assert.deepEqual(st[2].answer, [1]); assert.equal(st[3].answer, 'n');
    const choice = st[4].choices[st[4].answer].text; assert.equal(choice, a === 0 ? 'X²' : a < 0 ? '(X + ' + (-a) + ')²' : '(X − ' + a + ')²');
    assert.equal(new Set(st[4].choices.map((c) => c.text)).size, 4);
    const N = sub(A, a); assert.ok(!isZero(N)); assert.ok(isZero(mm(N, N)));   // (A − aI)² = 0 and A − aI ≠ 0: the minimal polynomial is (X − a)²
    const m = Number(/A\^\{(\d)\}/.exec(st[5].prompt)[1]); let An = I2; for (let i = 0; i < m; i++) An = mm(An, A); assert.equal(st[5].answer[0], An[0][1]);
  }
  assert.ok(seen > atLeast(150));
});

test('stats count the exam chains apart from the drills; the sheet has a worked example for each of the 14 sections', () => {
  const rounds = [{ mode: 'LEARN', settings: { lesson: 'linalg-chain', drills: [] }, score: 2, questions: [
    { op: 'la', drill: 'chain', seed: 1, step: 0, correct: true, timeMs: 3000 }, { op: 'la', drill: 'chain', seed: 1, step: 1, correct: false, timeMs: 5000 }, { op: 'la', drill: 'chain', seed: 1, step: 2, correct: true, hinted: true, timeMs: 4000 }] }];
  const s = L.stats(rounds);
  assert.equal(s.drill.chain.n, 3); assert.equal(s.drill.chain.right, 1); assert.equal(s.drill.chain.hinted, 1); assert.equal(s.drill.chain.avg, 4000);
  assert.equal(s.n, 3); assert.equal(L.DRILLS.length, 33); assert.ok(!L.IDS.includes('chain'));
  assert.equal(L.SECTIONS.length, 14);
  for (const sec of L.SECTIONS) { assert.ok(sec.example && sec.example.q && sec.example.steps.length >= 2, 'section ' + sec.n); assert.ok(sec.example.steps.every((t) => t.length > 10 && t.length < 260)); }
});
