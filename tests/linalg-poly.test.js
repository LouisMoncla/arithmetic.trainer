// Typed polynomials: χ_A by Faddeev–LeVerrier and P_A as the smallest product of (X − λ)^e that kills A, both computed here
// without the engine; and the many ways a person can write the same polynomial.
const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../js/linalg.js');

const { seeds,  atLeast } = require('./seeds.js');
const SEEDS = seeds(1500);
const I = (n) => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
const mm = (A, B) => A.map((r) => B[0].map((_, j) => r.reduce((s, x, k) => s + x * B[k][j], 0)));
const sub = (A, l) => A.map((r, i) => r.map((x, j) => x - (i === j ? l : 0)));
const isZero = (M) => M.every((r) => r.every((x) => x === 0));
const tr = (A) => A.reduce((s, r, i) => s + r[i], 0);
function faddeev(A) { const n = A.length; let M = I(n); const c = [1]; for (let k = 1; k <= n; k++) { const AM = mm(A, M); c.push(-tr(AM) / k); M = AM.map((r, i) => r.map((x, j) => x + (i === j ? c[k] : 0))); } return c.map((x) => x + 0); }
function intRoots(A) { let p = faddeev(A); const out = []; for (let x = -60; x <= 60; x++) for (;;) { if (p.length < 2) break; const q = [p[0]]; for (let i = 1; i < p.length; i++) q.push(p[i] + q[i - 1] * x); if (q[q.length - 1] !== 0) break; out.push(x); p = q.slice(0, -1); } return out; }
const matOf = (q) => q.mats[0].rows;

test('charpoly: the typed polynomial is the characteristic polynomial (Faddeev–LeVerrier), for 2×2, triangular and block matrices', () => {
  const seen = { 2: 0, 3: 0 };
  for (const s of SEEDS) {
    const q = L.make('charpoly', s), A = matOf(q); seen[A.length]++;
    assert.deepEqual(q.answer, faddeev(A), 'charpoly ' + s);
    assert.ok(L.check(q, q.answerText).ok, q.answerText); assert.ok(!L.check(q, '7').ok); assert.ok(!L.check(q, 'x^2').ok || q.answer.join() === '1,0,0');
    assert.ok(q.methods.length >= 2 && q.reason.includes('='));
  }
  assert.ok(seen[2] > atLeast(500) && seen[3] > atLeast(400), JSON.stringify(seen));
});

test('minpolytype: the typed polynomial annihilates A and no product of fewer factors does', () => {
  for (const s of SEEDS) {
    const q = L.make('minpolytype', s), A = matOf(q), n = A.length, rs = intRoots(A), distinct = [...new Set(rs)].sort((a, b) => a - b), alg = distinct.map((l) => rs.filter((x) => x === l).length);
    let best = null; const rec = (i, e) => { if (i === distinct.length) { let P = I(n); distinct.forEach((l, k) => { for (let t = 0; t < e[k]; t++) P = mm(P, sub(A, l)); }); const deg = e.reduce((a, b) => a + b, 0); if (isZero(P) && (best === null || deg < best.deg)) best = { e: e.slice(), deg }; return; } for (let k = 1; k <= alg[i]; k++) { e[i] = k; rec(i + 1, e); } };
    rec(0, []);
    let co = [1]; distinct.forEach((l, k) => { for (let t = 0; t < best.e[k]; t++) { const nx = co.concat([0]); for (let i = 0; i < co.length; i++) nx[i + 1] -= l * co[i]; co = nx; } });
    assert.deepEqual(q.answer, co.map((x) => x + 0), 'minpolytype ' + s);
    assert.ok(L.check(q, q.answerText).ok);
  }
});

test('the same polynomial written in many ways is accepted; a different one is not', () => {
  const q = { kind: 'poly', answer: [1, -7, 10] };
  for (const t of ['x^2-7x+10', 'X^2 - 7X + 10', '(x-2)(x-5)', '(X-2)*(X-5)', '10-7x+x^2', 'x²−7x+10', 'x^2-7*x+10', ' x^2 - 7x + 10 ', '(x-5)(x-2)']) assert.ok(L.check(q, t).ok, t);
  for (const t of ['x^2-7x+9', '(x-2)(x-5)(x-1)', 'x^2+7x+10', '-x^2+7x-10', '7', '0']) assert.ok(!L.check(q, t).ok, t);
  for (const t of ['', 'abc(', 'x^', '1/0']) assert.equal(L.check(q, t).value, null, 'unreadable: ' + t);
  assert.ok(L.check({ kind: 'poly', answer: [1, 0, 0] }, 'x^2').ok); assert.ok(L.check({ kind: 'poly', answer: [1, 0, 0, 0] }, 'x^3').ok);
  assert.ok(L.check({ kind: 'poly', answer: [1, -3, 3, -1] }, '(x-1)^3').ok);
  assert.deepEqual(L.IDS.filter((d) => ['charpoly', 'minpolytype'].includes(d)).length, 2);
  assert.equal(L.SECTIONS.find((x) => x.n === 4).drills.includes('minpolytype'), true); assert.equal(L.SECTIONS.find((x) => x.n === 5).drills.includes('charpoly'), true);
});
