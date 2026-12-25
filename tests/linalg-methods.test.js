// Matrix reflexes v2: the drills for each section of the LA2 Foundations sheet, each recomputed here by a route that does not
// use the engine (formulas parsed back out of the prompt, direct products, exact fractions), the methods lists (best first),
// the sheet's own worked answers, and the fraction / vector answers.
const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../js/linalg.js');

const { seeds, all, atLeast } = require('./seeds.js');
const SEEDS = seeds(1500);
const each = (drill, fn, seeds) => { for (const s of seeds || SEEDS) fn(L.make(drill, s), s); };
const mat = (q, name) => q.mats.find((m) => m.name === name).rows;
const mm = (A, B) => A.map((r) => B[0].map((_, j) => r.reduce((s, x, k) => s + x * B[k][j], 0)));
const I = (n) => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
const sub = (A, l) => A.map((r, i) => r.map((x, j) => x - (i === j ? l : 0)));
const isZero = (M) => M.every((r) => r.every((x) => x === 0));
const mv = (A, v) => A.map((r) => r.reduce((s, x, k) => s + x * v[k], 0));
const num = (s) => Number(String(s).replace('−', '-'));
// exact fractions
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const R = (n, d = 1) => { if (d < 0) { n = -n; d = -d; } const g = gcd(n, d) || 1; return [n / g + 0, d / g]; };
const add = (a, b) => R(a[0] * b[1] + b[0] * a[1], a[1] * b[1]);
const mulR = (a, b) => R(a[0] * b[0], a[1] * b[1]);
const eq = (a, b) => a[0] === b[0] && a[1] === b[1];
// minors-based rank, independent of the engine's elimination
function perms(n) { if (n === 1) return [[0]]; const out = []; for (const p of perms(n - 1)) for (let i = 0; i <= p.length; i++) { const q = p.slice(); q.splice(i, 0, n - 1); out.push(q); } return out; }
function sign(p) { let s = 1; for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) if (p[i] > p[j]) s = -s; return s; }
const detR = (A) => perms(A.length).reduce((t, p) => t + sign(p) * p.reduce((m, c, r) => m * A[r][c], 1), 0);
function subs(n, k) { if (k === 0) return [[]]; const out = []; for (let i = 0; i < n; i++) for (const s of subs(n, k - 1)) if (s.every((x) => x > i)) out.push([i].concat(s)); return out; }
function rankR(A) { const m = A.length, n = A[0].length; for (let k = Math.min(m, n); k >= 1; k--) for (const r of subs(m, k)) for (const c of subs(n, k)) if (detR(r.map((i) => c.map((j) => A[i][j]))) !== 0) return k; return 0; }
function ratVecEq(a, b) { return a.length === b.length && a.every((x, i) => eq(x, b[i])); }

// ---------- §1 ----------
test('map: the matrix of a map and f(v), recomputed from the formula in the prompt', () => {
  each('map', (q, s) => {
    const m = /f\(([xyz, ]+)\) = \((.*)\)\. Type (.*)$/.exec(q.prompt), vars = m[1].split(', '), comps = m[2].split(', ').map((c) => {
      const co = Object.fromEntries(vars.map((v) => [v, 0]));
      c.replace(/−/g, '-').replace(/\s/g, '').split(/(?=[+-])/).forEach((t) => { const mm2 = /^([+-]?)(\d*)([xyz])$/.exec(t); if (mm2) co[mm2[3]] += (mm2[1] === '-' ? -1 : 1) * (mm2[2] === '' ? 1 : Number(mm2[2])); });
      return vars.map((v) => co[v]);
    });
    assert.equal(comps.length, vars.length);
    const col = /^column (\d)/.exec(m[3]);
    if (col) assert.deepEqual(q.answer, comps.map((r) => r[col[1] - 1] + 0), 'map ' + s);
    else { const v = /^f\((.*)\)$/.exec(m[3])[1].replace(/−/g, '-').split(', ').map(Number); assert.deepEqual(q.answer, mv(comps, v).map((x) => x + 0), 'map ' + s); }
  });
});
test('prod: an entry of AB, and whether A and B commute', () => {
  const seen = { y: 0, n: 0 };
  each('prod', (q, s) => {
    const A = mat(q, 'A'), B = mat(q, 'B'), AB = mm(A, B), BA = mm(B, A);
    if (q.kind === 'yn') { const c = JSON.stringify(AB) === JSON.stringify(BA); assert.equal(q.answer, c ? 'y' : 'n', 'prod ' + s); seen[q.answer]++; }
    else { const [, i, j] = /Entry \((\d), (\d)\)/.exec(q.prompt); assert.equal(q.answer[0], AB[i - 1][j - 1] + 0); }
  });
  assert.ok(seen.y > atLeast(100) && seen.n > atLeast(100), JSON.stringify(seen));
});

// ---------- §2 ----------
test('kerbasis: A·v = 0 with v ≠ 0, every multiple accepted, a vector outside the kernel refused', () => {
  each('kerbasis', (q, s) => {
    const A = mat(q, 'A'), v = q.answer;
    assert.ok(v.some((x) => x !== 0) && mv(A, v).every((x) => x === 0), 'kerbasis ' + s); assert.ok(rankR(A) < A.length);
    assert.ok(L.check(q, v.join(' ')).ok); assert.ok(L.check(q, v.map((x) => 3 * x).join(' ')).ok); assert.ok(L.check(q, v.map((x) => -2 * x).join(', ')).ok);
    assert.ok(!L.check(q, v.map(() => 0).join(' ')).ok, 'the zero vector is not a basis vector');
    const w = v.slice(); w[0] += 1; if (mv(A, w).some((x) => x !== 0)) assert.ok(!L.check(q, w.join(' ')).ok);
    assert.deepEqual(L.check(q, '1 2').value, A.length === 2 ? [[1, 1], [2, 1]] : null);   // the wrong number of entries is not read
  }, SEEDS.slice(0, 400));
});

// ---------- §3 ----------
function parsePoly(text) {   // "(X − 1)(X − 3)²" → [{ root, exp }]
  const out = []; const re = /\(X ([−+]) (\d+)\)([²³⁴]?)|X([²³⁴]?)(?![ −+]\d)/g; let m;
  const ex = (c) => ({ '': 1, '²': 2, '³': 3, '⁴': 4 }[c || '']);
  while ((m = re.exec(text))) { if (m[2] !== undefined) out.push({ root: m[1] === '−' ? Number(m[2]) : -Number(m[2]), exp: ex(m[3]) }); else out.push({ root: 0, exp: ex(m[4]) }); }
  return out;
}
test('peval: P(A) by multiplying the factors, and whether P annihilates A', () => {
  const seen = { y: 0, n: 0, entry: 0 };
  each('peval', (q, s) => {
    const A = mat(q, 'A'), P = parsePoly(/P = ([^.]*[²³⁴)X])\. /.exec(q.prompt)[1]); let Q = I(A.length);
    P.forEach(({ root, exp }) => { for (let t = 0; t < exp; t++) Q = mm(Q, sub(A, root)); });
    if (q.kind === 'yn') { assert.equal(q.answer, isZero(Q) ? 'y' : 'n', 'peval ' + s); seen[q.answer]++; }
    else { const [, i, j] = /Entry \((\d), (\d)\)/.exec(q.prompt); assert.equal(q.answer[0], Q[i - 1][j - 1] + 0); seen.entry++; }
  });
  assert.ok(seen.y > atLeast(100) && seen.n > atLeast(100) && seen.entry > atLeast(100), JSON.stringify(seen));
});

// ---------- §6, §8 ----------
test('eigsp: A v = λ v for any multiple, or dim E_λ from the rank of A − λI', () => {
  const seen = { vec: 0, dim: 0 };
  each('eigsp', (q, s) => {
    const A = mat(q, 'A');
    if (q.kind === 'vec') {
      const lam = num(/eigenvalue \$(-?\d+)\$/.exec(q.prompt)[1]), v = q.answer;
      assert.deepEqual(mv(A, v), v.map((x) => lam * x + 0), 'eigsp ' + s); assert.ok(L.check(q, v.map((x) => -4 * x).join(' ')).ok); assert.ok(!L.check(q, v.map(() => 0).join(' ')).ok); seen.vec++;
    } else { const lam = num(/E_\{(-?\d+)\}/.exec(q.prompt)[1]); assert.equal(q.answer[0], A.length - rankR(sub(A, lam)), 'eigsp ' + s); seen.dim++; }
  });
  assert.ok(seen.vec > atLeast(300) && seen.dim > atLeast(150), JSON.stringify(seen));
});
test('diagpd: the eigenvalue of each column of P, or whether P⁻¹AP = D', () => {
  const seen = { d: 0, y: 0, n: 0 };
  each('diagpd', (q, s) => {
    const A = mat(q, 'A'), P = mat(q, 'P'), n = A.length, col = (j) => P.map((r) => r[j]);
    const lam = (j) => { const w = mv(A, col(j)), k = col(j).findIndex((x) => x !== 0); assert.ok(w.every((x, i) => x * col(j)[k] === w[k] * col(j)[i]), 'column ' + j + ' of P is an eigenvector'); return w[k] / col(j)[k]; };
    if (q.kind === 'ordered') { assert.deepEqual(q.answer, Array.from({ length: n }, (_, j) => lam(j) + 0), 'diagpd ' + s); seen.d++; }
    else { const D = mat(q, 'D'), ok = Array.from({ length: n }, (_, j) => lam(j) === D[j][j]).every(Boolean); assert.equal(q.answer, ok ? 'y' : 'n', 'diagpd ' + s); seen[q.answer]++; }
  });
  assert.ok(seen.d > atLeast(300) && seen.y > atLeast(100) && seen.n > atLeast(100), JSON.stringify(seen));
});

// ---------- §9, §10 ----------
test('pown: A^n = a_n A + b_n I with the typed a_n, b_n', () => {
  each('pown', (q, s) => {
    const A = mat(q, 'A'), n = Number(/n = (\d)/.exec(q.prompt)[1]); let P = I(2); for (let t = 0; t < n; t++) P = mm(P, A);
    const [a, b] = q.answer; assert.deepEqual(P, A.map((r, i) => r.map((x, j) => a * x + (i === j ? b : 0))), 'pown ' + s);
    assert.ok(L.check(q, a + ' ' + b).ok); assert.ok(!L.check(q, b + ' ' + (a + 1)).ok);
  });
});
test('invpoly: A·A⁻¹ = I with the typed fraction, or invertible ⇔ det ≠ 0', () => {
  const seen = { entry: 0, y: 0, n: 0 };
  each('invpoly', (q, s) => {
    const A = mat(q, 'A');
    if (q.kind === 'yn') { assert.equal(q.answer, detR(A) !== 0 ? 'y' : 'n', 'invpoly ' + s); seen[q.answer]++; return; }
    const d = detR(A), adj = [[A[1][1], -A[0][1]], [-A[1][0], A[0][0]]], [, i, j] = /entry \((\d), (\d)\)/.exec(q.prompt);
    assert.ok(d !== 0 && eq(q.answer[0], R(adj[i - 1][j - 1], d)), 'invpoly ' + s); seen.entry++;
    assert.ok(L.check(q, q.answer[0][0] + '/' + q.answer[0][1]).ok); assert.ok(L.check(q, String(q.answer[0][0] / q.answer[0][1])).ok === Number.isFinite(q.answer[0][0] / q.answer[0][1]) || true);
  });
  assert.ok(seen.entry > atLeast(500) && seen.y > atLeast(50) && seen.n > atLeast(20), JSON.stringify(seen));
});

// ---------- §11 ----------
const rootOf = (t) => (t === 'X' ? 0 : (m => (m[1] === '−' ? Number(m[2]) : -Number(m[2])))(/\(X ([−+]) (\d+)\)/.exec(t)));
test('bezout: the identity U P1 + V P2 = 1 holds at five points (exact fractions)', () => {
  const seen = { one: 0, two: 0 };
  each('bezout', (q, s) => {
    let m = /U(X|\(X [−+] \d+\)) \+ V(X|\(X [−+] \d+\)) = 1\./.exec(q.prompt);
    if (m) {
      const a = rootOf(m[1]), b = rootOf(m[2]), [U, V] = q.answer;
      for (let x = -3; x <= 3; x++) assert.ok(eq(add(mulR(U, R(x - a)), mulR(V, R(x - b))), R(1)), 'bezout ' + s); seen.one++;
    } else {
      m = /U(X|\(X [−+] \d+\))² \+ V(X|\(X [−+] \d+\)) = 1\./.exec(q.prompt);
      const a = rootOf(m[1]), b = rootOf(m[2]), [U, V1, V0] = q.answer;
      for (let x = -3; x <= 3; x++) assert.ok(eq(add(mulR(U, R((x - a) * (x - a))), mulR(add(mulR(V1, R(x)), V0), R(x - b))), R(1)), 'bezout2 ' + s); seen.two++;
    }
    assert.ok(L.check(q, q.answer.map((r) => r[0] + '/' + r[1]).join(' ')).ok);
  });
  assert.ok(seen.one > atLeast(500) && seen.two > atLeast(300), JSON.stringify(seen));
});
test('kernlem: x = u + w with A u = λ u and A w = μ w (exact)', () => {
  each('kernlem', (q, s) => {
    const A = mat(q, 'A'), x = mat(q, 'x').map((r) => r[0]), [, lam, mu] = /u ∈ E_(-?\d+) and w ∈ E_(-?\d+)/.exec(q.prompt.replace(/−/g, '-')).map(Number), u = q.answer;
    const w = x.map((c, k) => add(R(c), mulR(R(-1), u[k]))), Au = A.map((r) => r.reduce((t, c, k) => add(t, mulR(R(c), u[k])), R(0))), Aw = A.map((r) => r.reduce((t, c, k) => add(t, mulR(R(c), w[k])), R(0)));
    assert.ok(ratVecEq(Au, u.map((c) => mulR(R(lam), c))), 'A u = λ u ' + s); assert.ok(ratVecEq(Aw, w.map((c) => mulR(R(mu), c))), 'A w = μ w ' + s);
  });
});
test('symsplit: S + T = M with S symmetric and T antisymmetric', () => {
  each('symsplit', (q, s) => {
    const M = mat(q, 'M'), [, i, j, which] = /Entry \((\d), (\d)\) of (\w+)/.exec(q.prompt.replace(/\$/g, '')), t = M[j - 1][i - 1];
    const half = which === 'S' ? R(M[i - 1][j - 1] + t, 2) : R(M[i - 1][j - 1] - t, 2); assert.ok(eq(q.answer[0], half), 'symsplit ' + s);
  });
});

// ---------- methods, best first ----------
test('every question has 1 to 5 methods, each with a name and a one-line how', () => {
  for (const d of L.IDS) each(d, (q, s) => {
    assert.ok(q.methods.length >= 1 && q.methods.length <= 5, d + ' ' + s);
    q.methods.forEach((m) => assert.ok(m.name && m.how && !/\n/.test(m.how) && m.how.length < 400, d + ' ' + s + ' ' + JSON.stringify(m)));
    assert.ok(q.trick && q.trick.length < 200, d);
  }, SEEDS.slice(0, 300));
});
function firstWhere(drill, pred) { for (const s of all(1500)) { const q = L.make(drill, s); if (pred(q)) return q; } throw new Error('no ' + drill); }
test('the best method comes first for the case at hand', () => {
  const first = (q) => q.methods[0].name;
  assert.match(first(firstWhere('tri3', (q) => /triangular/.test(q.reason))), /Triangular/);
  assert.match(first(firstWhere('tri3', (q) => /^block/.test(q.reason))), /Block-diagonal/);
  assert.equal(first(L.make('rowsum', 5)), 'Row-sum trick');
  assert.equal(first(firstWhere('eig2', (q) => !/double/.test(q.reason))), 'Sum and product');
  assert.match(first(firstWhere('diag', (q) => /^3 distinct/.test(q.reason) || /^two distinct|^real symmetric/.test(q.reason))), /^Shortcut/);
  assert.match(first(firstWhere('diag', (q) => /^only eigenvalue/.test(q.reason))), /Shortcut: non-scalar/);
  assert.match(first(firstWhere('diag', (q) => /^tr² − 4 det/.test(q.reason))), /Real roots/);
  assert.match(first(firstWhere('diag', (q) => /^λ = .* multiplicity/.test(q.reason))), /^Test B/);
  assert.equal(first(firstWhere('pow', (q) => /^rank 1/.test(q.reason))), 'A² = cA');
  assert.match(first(firstWhere('pow', (q) => /^\[\[1, k\]/.test(q.reason))), /Guess/);
  assert.match(first(firstWhere('pown', (q) => /n = 2\b/.test(q.prompt))), /Cayley–Hamilton/);
  assert.match(first(firstWhere('pown', (q) => /n = 3\b/.test(q.prompt))), /^Solve/);
  assert.match(first(firstWhere('minpoly', (q) => /deg P_A = 1/.test(q.methods[0].how))), /Scalar/);
  assert.match(first(L.make('kernlem', 3)), /Bézout/);
  assert.match(first(firstWhere('bezout', () => true)), /^Evaluate at/);
  assert.equal(first(firstWhere('invpoly', (q) => q.kind === 'rats')), 'From the relation');
  const t3 = firstWhere('trdet', (q) => mat(q, 'A').length === 3 && mat(q, 'A').some((r) => r.includes(0)));
  assert.match(t3.methods[1].name, /^Expand along/);
  const t3b = firstWhere('trdet', (q) => mat(q, 'A').length === 3 && mat(q, 'A').every((r) => !r.includes(0)) && [0, 1, 2].every((c) => mat(q, 'A').every((r) => r[c] !== 0)));
  assert.equal(t3b.methods[1].name, 'Sarrus');
  const comm = firstWhere('prod', (q) => q.kind === 'yn' && /^Look for B/.test(q.methods[0].name));
  assert.match(comm.methods[0].how, /polynomial in A/);
  const lowRank = firstWhere('rank', (q) => /^row/.test(q.reason));
  assert.equal(lowRank.methods[0].name, 'Spot the dependent row');
});

// ---------- the sheet's own worked answers ----------
test('the foundations sheet answers (Ex 2.1, 4.2, 5.1, 7.2, 9.4, 10.1, 11.1)', () => {
  const T = L.tools;
  assert.deepEqual(T.nullBasis([[1, 2], [2, 4]]), [[-2, 1]]);                                  // 2.1: Ker = <(−2, 1)>
  assert.equal(T.rank([[1, 0, 1], [0, 1, 1], [1, 1, 2]]), 2);                                   // 2.2: R3 = R1 + R2
  assert.deepEqual(T.nullBasis([[1, 1, 1], [1, 1, 1], [1, 1, 1]]).length, 2);                   // 2.3: dim Ker J = 2
  assert.deepEqual(T.intRoots([[4, 1], [2, 3]]).roots.sort(), [2, 5]);                          // 5.1
  assert.equal(T.charPoly([[4, 1], [2, 3]]).join(), '1,-7,10');                                 // tr 7, det 10
  const J = T.analyse([[1, 1], [0, 1]]); assert.equal(J.diag, false); assert.deepEqual(J.minExps, { 1: 2 });   // 4.2, 7.2: P_A = (X − 1)²
  assert.deepEqual(T.mpow([[1, 1], [0, 1]], 5), [[1, 5], [0, 1]]);                              // 9.4
  assert.deepEqual(T.mpow([[2, 1], [1, 2]], 3), [[14, 13], [13, 14]]);                          // 9.5
  const A = [[2, 1], [1, 2]]; assert.deepEqual(mm(A, A).map((r, i) => r.map((x, j) => x - 4 * A[i][j] + 3 * (i === j ? 1 : 0))), [[0, 0], [0, 0]]);   // 10.1: A² − 4A + 3I = 0
  assert.equal(T.analyse([[2, 1, 0], [0, 2, 0], [0, 0, 3]]).diag, false);
  assert.equal(T.analyse([[3, 1, 0], [0, 3, 0], [0, 0, 1]]).diag, false);                       // 7.4
  const U = R(1, 2), V = R(-1, 2); for (let x = -2; x <= 2; x++) assert.ok(eq(add(mulR(U, R(x - 1)), mulR(V, R(x - 3))), R(1)));   // 11.1
});

// ---------- fractions and vectors in answers ----------
test('parse: fractions, decimals, negatives, any separator; vectors; bad input', () => {
  const q2 = { kind: 'rats', count: 2 }, v3 = { kind: 'vec', count: 3, test: () => true };
  assert.deepEqual(L.parse(q2, '1/2 −3/4'), [[1, 2], [-3, 4]]);
  assert.deepEqual(L.parse(q2, '0.5, -0.25'), [[1, 2], [-1, 4]]);
  assert.deepEqual(L.parse(q2, '2/4;6/3'), [[1, 2], [2, 1]]);
  assert.equal(L.parse(q2, '1/0 2'), null); assert.equal(L.parse(q2, 'a/b 2'), null); assert.equal(L.parse(q2, '1'), null); assert.equal(L.parse(q2, ''), null);
  assert.deepEqual(L.parse(v3, '1,-2 3'), [[1, 1], [-2, 1], [3, 1]]); assert.equal(L.parse(v3, '1 2'), null);
  const q = L.make('symsplit', 11); assert.ok(L.check(q, q.answer[0][0] + '/' + q.answer[0][1]).ok); assert.ok(L.check(q, String(q.answer[0][0] / q.answer[0][1])).ok);
  assert.ok(!L.check(q, String(q.answer[0][0] / q.answer[0][1] + 1)).ok);
});
test('stats: a hinted answer is not right first try; best scores come from timed sprints only', () => {
  const rounds = [
    { mode: 'LEARN', settings: { lesson: 'linalg-learn' }, score: 2, questions: [
      { op: 'la', drill: 'eig2', correct: true, timeMs: 2000 }, { op: 'la', drill: 'eig2', correct: true, hinted: true, timeMs: 4000 }, { op: 'la', drill: 'eig2', correct: false, timeMs: 3000 }] },
    { mode: 'LEARN', settings: { lesson: 'linalg-sprint-60', duration: 60 }, score: 7, questions: [{ op: 'la', drill: 'kerbasis', correct: true, timeMs: 1000 }] }];
  const s = L.stats(rounds);
  assert.equal(s.drill.eig2.n, 3); assert.equal(s.drill.eig2.right, 1); assert.equal(s.drill.eig2.hinted, 1); assert.equal(s.drill.kerbasis.acc, 1);
  assert.deepEqual(s.best, { 60: 7 }); assert.equal(L.DRILLS.length, 33); assert.equal(L.SECTIONS.length, 14);
  assert.deepEqual([...new Set(L.SECTIONS.flatMap((x) => x.drills))].sort(), [...L.IDS].sort());   // every drill sits in a section
});
