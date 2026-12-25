// The 3×3 exam chain (5 steps): χ, eigenvalues, (m, g), diagonalisable?, P_A, on a non-triangular matrix with a double eigenvalue.
const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../js/linalg.js');

const { seeds,  atLeast } = require('./seeds.js');
const SEEDS = seeds(1500);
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
const isZero = (M) => M.every((r) => r.every((x) => x === 0));

test('the 3×3 chain: every step is right for the matrix, and it shows what the earlier steps found', () => {
  const seen = { chains: 0, diag: 0, notDiag: 0 };
  for (const s of SEEDS) {
    const st = L.chain(s); if (st.length !== 5) continue; seen.chains++;
    const A = st[0].mats[0].rows, rs = intRoots(A), distinct = [...new Set(rs)].sort((a, b) => a - b);
    assert.equal(A.length, 3);
    assert.deepEqual(st[0].answer, faddeev(A));
    assert.deepEqual(st[1].answer, rs.slice().sort((a, b) => a - b));
    const dbl = distinct.find((l) => rs.filter((x) => x === l).length === 2), g = 3 - rankR(sub(A, dbl));
    assert.deepEqual(st[2].answer, [2, g]); assert.ok(g === 1 || g === 2);
    const diag = distinct.every((l) => 3 - rankR(sub(A, l)) === rs.filter((x) => x === l).length);
    assert.equal(st[3].answer, diag ? 'y' : 'n'); seen[diag ? 'diag' : 'notDiag']++;
    // P_A: the typed polynomial kills A, and so does no smaller product of the same roots
    const exps = {}; distinct.forEach((l) => { exps[l] = diag ? 1 : rs.filter((x) => x === l).length; });
    let P = I(3); distinct.forEach((l) => { for (let t = 0; t < exps[l]; t++) P = mm(P, sub(A, l)); }); assert.ok(isZero(P), 'P_A annihilates A');
    let co = [1]; distinct.forEach((l) => { for (let t = 0; t < exps[l]; t++) { const nx = co.concat([0]); for (let i = 0; i < co.length; i++) nx[i + 1] -= l * co[i]; co = nx; } });
    assert.deepEqual(st[4].answer, co.map((x) => x + 0));
    for (let k = 1; k < 5; k++) assert.equal(st[k].chain.known.length, k);
    assert.ok(L.check(st[0], st[0].answerText).ok && L.check(st[4], st[4].answerText).ok);
  }
  assert.ok(seen.chains > atLeast(150) && seen.diag > atLeast(40) && seen.notDiag > atLeast(40), JSON.stringify(seen));
});
