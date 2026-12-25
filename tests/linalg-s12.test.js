// Sections 12–14 of the updated sheet: χ_A of 3×3 and block matrices, tr and det from χ, similar matrices, Aⁿ by Cayley–Hamilton,
// 3×3 inverses, candidates for P_A, multiplicities, split over R and C. Each is recomputed here without the engine (Faddeev–LeVerrier,
// permutation determinants, minors for ranks, the cubic discriminant, exact fractions).
const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../js/linalg.js');

const { seeds,  atLeast } = require('./seeds.js');
const SEEDS = seeds(1500);
const each = (drill, fn) => { for (const s of SEEDS) fn(L.make(drill, s), s); };
const mat = (q, n) => q.mats.find((m) => m.name === n).rows;
const I = (n) => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
const mm = (A, B) => A.map((r) => B[0].map((_, j) => r.reduce((s, x, k) => s + x * B[k][j], 0)));
const sub = (A, l) => A.map((r, i) => r.map((x, j) => x - (i === j ? l : 0)));
const tr = (A) => A.reduce((s, r, i) => s + r[i], 0);
function perms(n) { if (n === 1) return [[0]]; const out = []; for (const p of perms(n - 1)) for (let i = 0; i <= p.length; i++) { const q = p.slice(); q.splice(i, 0, n - 1); out.push(q); } return out; }
function sign(p) { let s = 1; for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) if (p[i] > p[j]) s = -s; return s; }
const detR = (A) => perms(A.length).reduce((t, p) => t + sign(p) * p.reduce((m, c, r) => m * A[r][c], 1), 0);
function subs(n, k) { if (k === 0) return [[]]; const out = []; for (let i = 0; i < n; i++) for (const s of subs(n, k - 1)) if (s.every((x) => x > i)) out.push([i].concat(s)); return out; }
function rankR(A) { const m = A.length, n = A[0].length; for (let k = Math.min(m, n); k >= 1; k--) for (const r of subs(m, k)) for (const c of subs(n, k)) if (detR(r.map((i) => c.map((j) => A[i][j]))) !== 0) return k; return 0; }
function faddeev(A) { const n = A.length; let M = I(n); const c = [1]; for (let k = 1; k <= n; k++) { const AM = mm(A, M); c.push(-tr(AM) / k); M = AM.map((r, i) => r.map((x, j) => x + (i === j ? c[k] : 0))); } return c.map((x) => x + 0); }
function intRoots(A) { let p = faddeev(A); const out = []; for (let x = -60; x <= 60; x++) for (;;) { if (p.length < 2) break; const q = [p[0]]; for (let i = 1; i < p.length; i++) q.push(p[i] + q[i - 1] * x); if (q[q.length - 1] !== 0) break; out.push(x); p = q.slice(0, -1); } return out; }
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const R = (n, d = 1) => { if (d < 0) { n = -n; d = -d; } const g = gcd(n, d) || 1; return [n / g + 0, d / g]; };
const eqR = (a, b) => a[0] === b[0] && a[1] === b[1];
const isTri = (A) => A.every((r, i) => r.every((x, j) => j >= i || x === 0)) || A.every((r, i) => r.every((x, j) => j <= i || x === 0));
// "X³ − 6X² + 11X − 6" back into coefficients
function coeffsOf(text, n) {
  const co = new Array(n + 1).fill(0), t = text.replace(/\s/g, '').replace(/−/g, '-'), terms = t.match(/[+-]?[^+-]+/g) || [];
  for (const term of terms) { const m = /^([+-]?)(\d*)(X(?:[²³⁴⁵])?)?$/.exec(term); const deg = !m[3] ? 0 : m[3] === 'X' ? 1 : { '²': 2, '³': 3, '⁴': 4, '⁵': 5 }[m[3][1]]; co[n - deg] += (m[1] === '-' ? -1 : 1) * (m[2] === '' ? 1 : Number(m[2])); }
  return co;
}

test('chi3: the typed polynomial is det(XI − A) for a 3×3 that is not triangular', () => {
  each('chi3', (q, s) => { const A = mat(q, 'A'); assert.equal(A.length, 3); assert.ok(!isTri(A)); assert.deepEqual(q.answer, faddeev(A), 'chi3 ' + s); assert.ok(L.check(q, q.answerText).ok); assert.ok(!L.check(q, 'x^3').ok); });
});
test('chiblock: the product of the blocks equals the characteristic polynomial of the 4×4 or block-triangular 3×3', () => {
  const seen = { 3: 0, 4: 0 };
  each('chiblock', (q, s) => { const A = mat(q, 'A'); seen[A.length]++; assert.deepEqual(q.answer, faddeev(A), 'chiblock ' + s); assert.ok(L.check(q, q.answerText).ok); });
  assert.ok(seen[3] > atLeast(400) && seen[4] > atLeast(400), JSON.stringify(seen));
});
test('chicoef: tr and det read from the coefficients of χ (shown in the prompt)', () => {
  each('chicoef', (q, s) => {
    const m = /χ_A = ([^(]*) \(a (\d)×\d matrix\)/.exec(q.prompt), n = Number(m[2]), co = coeffsOf(m[1], n);
    assert.equal(co[0], 1); assert.deepEqual(q.answer, [-co[1] + 0, (n % 2 ? -1 : 1) * co[n] + 0], 'chicoef ' + s);
  });
});
test('similar: equal χ and equal ranks of the powers of A − λI, else not (and conjugated matrices always are)', () => {
  const seen = { y: 0, n: 0, sameChiNotSimilar: 0 };
  each('similar', (q, s) => {
    const A = mat(q, 'A'), B = mat(q, 'B'), n = A.length, sameChi = JSON.stringify(faddeev(A)) === JSON.stringify(faddeev(B));
    let truth = sameChi;
    if (sameChi) for (const l of [...new Set(intRoots(A))]) { let PA = sub(A, l), PB = sub(B, l), QA = PA, QB = PB; for (let k = 1; k <= n; k++) { if (rankR(QA) !== rankR(QB)) truth = false; QA = mm(QA, PA); QB = mm(QB, PB); } }
    assert.equal(q.answer, truth ? 'y' : 'n', 'similar ' + s); seen[q.answer]++; if (sameChi && !truth) seen.sameChiNotSimilar++;
  });
  assert.ok(seen.y > atLeast(300) && seen.n > atLeast(300) && seen.sameChiNotSimilar > atLeast(100), JSON.stringify(seen));
});
test('chred: A^n = a_n A + b_n I for any 2×2, irrational eigenvalues included', () => {
  let irrational = 0;
  each('chred', (q, s) => {
    const A = mat(q, 'A'), n = Number(/n = (\d)/.exec(q.prompt)[1]); let P = I(2); for (let i = 0; i < n; i++) P = mm(P, A);
    const [a, b] = q.answer; assert.deepEqual(P, A.map((r, i) => r.map((x, j) => a * x + (i === j ? b : 0))), 'chred ' + s);
    const d = tr(A) ** 2 - 4 * detR(A); if (d >= 0 && !Number.isInteger(Math.sqrt(d)) || d < 0) irrational++;
  });
  assert.ok(irrational > atLeast(300), 'a good share of the matrices have no integer eigenvalues: ' + irrational);
});
test('inv3: the typed fraction is the (i, j) entry of A⁻¹ (A·A⁻¹ = I, exact)', () => {
  each('inv3', (q, s) => {
    const A = mat(q, 'A'), d = detR(A), [, ii, jj] = /Entry \((\d), (\d)\)/.exec(q.prompt), i = Number(ii), j = Number(jj), minor = (r, c) => detR(A.filter((_, k) => k !== r).map((row) => row.filter((_, k) => k !== c)));
    assert.ok(d !== 0); assert.ok(eqR(q.answer[0], R(((i - 1 + j - 1) % 2 ? -1 : 1) * minor(j - 1, i - 1), d)), 'inv3 ' + s);
    assert.deepEqual(coeffsOf(/χ_A = ([^.]*)\./.exec(q.prompt)[1], 3), faddeev(A));
    assert.ok(L.check(q, q.answer[0][0] + '/' + q.answer[0][1]).ok);
  });
});
test('ncand: the number of candidates is the product of the multiplicities (the divisors with every eigenvalue)', () => {
  each('ncand', (q, s) => {
    const txt = /χ_A = (.*)\. How many/.exec(q.prompt)[1], facs = [...txt.matchAll(/\((?:X [−+] \d+)\)([²³⁴]?)|X([²³⁴]?)/g)].map((m) => ({ '': 1, '²': 2, '³': 3, '⁴': 4 }[m[1] !== undefined ? m[1] : m[2]]));
    assert.equal(q.answer[0], facs.reduce((a, b) => a * b, 1), 'ncand ' + s);
  });
});
test('mult: m from the characteristic polynomial, g = n − rk(A − λI); diagonalisable iff g = m for every multiple root', () => {
  const seen = { mg: 0, y: 0, n: 0, deficient: 0 };
  each('mult', (q, s) => {
    const A = mat(q, 'A'), rs = intRoots(A);
    assert.equal(rs.length, 3); assert.ok(!isTri(A));
    if (q.kind === 'ordered') { const l = Number(/\\lambda = (-?\d+)\$/.exec(q.prompt)[1]); const m = rs.filter((x) => x === l).length, g = 3 - rankR(sub(A, l)); assert.deepEqual(q.answer, [m, g], 'mult ' + s); assert.ok(g >= 1 && g <= m); seen.mg++; if (g < m) seen.deficient++; }
    else { const ok = [...new Set(rs)].every((l) => 3 - rankR(sub(A, l)) === rs.filter((x) => x === l).length); assert.equal(q.answer, ok ? 'y' : 'n', 'mult ' + s); seen[q.answer]++; }
  });
  assert.ok(seen.mg > atLeast(500) && seen.y > atLeast(100) && seen.n > atLeast(100) && seen.deficient > atLeast(100), JSON.stringify(seen));
});
test('splitfield: split over R by the cubic discriminant, diagonalisable by distinct roots or by the ranks', () => {
  const seen = { y: 0, n: 0, R: 0, C: 0 };
  each('splitfield', (q, s) => {
    const A = mat(q, 'A'), c = faddeev(A), b = c[1], cc = c[2], d = c[3], disc = 18 * b * cc * d - 4 * b * b * b * d + b * b * cc * cc - 4 * cc * cc * cc - 27 * d * d;
    const splitR = disc >= 0; let diagC, diagR;
    if (disc !== 0) { diagC = true; diagR = splitR; } else { const rs = intRoots(A); diagC = diagR = [...new Set(rs)].every((l) => 3 - rankR(sub(A, l)) === rs.filter((x) => x === l).length); }
    const what = /split over/.test(q.prompt) ? 'splitR' : /over \$\\mathbb\{R\}\$/.test(q.prompt) ? 'diagR' : 'diagC';
    assert.equal(q.answer, (what === 'splitR' ? splitR : what === 'diagR' ? diagR : diagC) ? 'y' : 'n', 'splitfield ' + s); seen[q.answer]++; seen[what === 'diagC' ? 'C' : 'R']++;
  });
  assert.ok(seen.y > atLeast(400) && seen.n > atLeast(300) && seen.C > atLeast(300), JSON.stringify(seen));
});

test('the new sections: tricks, a worked example, targets, and every drill has methods best-first', () => {
  for (const n of [12, 13, 14]) { const sec = L.SECTIONS.find((x) => x.n === n); assert.ok(sec && sec.trick.length >= 4 && sec.example.steps.length >= 3 && sec.drills.length >= 2); }
  for (const d of ['chi3', 'chiblock', 'chicoef', 'similar', 'chred', 'inv3', 'ncand', 'mult', 'splitfield']) { assert.ok(L.IDS.includes(d), d); assert.ok(L.TARGET[d] >= 5 && L.TARGET[d] <= 60); assert.ok(L.make(d, 7).methods.length >= 2, d); }
  // the sheet's own answers: 12.3 companion, 12.4, 13.5, 14.3
  const T = L.tools;
  assert.equal(faddeev([[0, 1, 0], [0, 0, 1], [6, -11, 6]]).join(), '1,-6,11,-6');
  assert.equal(faddeev([[1, 1, 0], [0, 1, 1], [1, 0, 1]]).join(), '1,-3,3,-2');                   // (X − 1)³ − 1
  const A = [[1, 2], [3, 4]]; assert.deepEqual(mm(mm(A, A), A), A.map((r, i) => r.map((x, j) => 27 * x + (i === j ? 10 : 0))));   // A³ = 27A + 10I
  const B = [[2, 1, 1], [1, 2, 1], [1, 1, 2]]; assert.equal(faddeev(B).join(), '1,-6,9,-4'); assert.equal(3 - rankR(sub(B, 1)), 2); assert.ok(T.analyse(B).diag);
  assert.deepEqual(T.mpow([[1, 1], [0, 1]], 3), [[1, 3], [0, 1]]);
});
