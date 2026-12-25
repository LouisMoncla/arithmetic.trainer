// Matrix reflexes (js/linalg.js). Every drill is run on thousands of seeds and its answer is recomputed here by routes
// that do not use the engine's own tools: determinants by permutations, rank by the largest non-zero minor, the
// characteristic polynomial by Faddeev–LeVerrier, diagonalisability and the minimal polynomial by testing which products
// of (A − λI) vanish.
const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../js/linalg.js');

const { seeds, all, atLeast } = require('./seeds.js');
const SEEDS = seeds(2000);

// ---------- independent reference ----------
function perms(n) { if (n === 1) return [[0]]; const out = []; for (const p of perms(n - 1)) for (let i = 0; i <= p.length; i++) { const q = p.slice(); q.splice(i, 0, n - 1); out.push(q); } return out; }
function sign(p) { let s = 1; for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) if (p[i] > p[j]) s = -s; return s; }
function detR(A) { const n = A.length; return perms(n).reduce((t, p) => t + sign(p) * p.reduce((m, c, r) => m * A[r][c], 1), 0); }
function subs(n, k) { if (k === 0) return [[]]; const out = []; for (let i = 0; i < n; i++) for (const s of subs(n, k - 1)) if (s.every((x) => x > i)) out.push([i].concat(s)); return out; }
function rankR(A) {   // the largest k with a non-zero k×k minor
  const m = A.length, n = A[0].length;
  for (let k = Math.min(m, n); k >= 1; k--) for (const r of subs(m, k)) for (const c of subs(n, k)) if (detR(r.map((i) => c.map((j) => A[i][j]))) !== 0) return k;
  return 0;
}
const I = (n) => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
const mm = (A, B) => A.map((r) => B[0].map((_, j) => r.reduce((s, x, k) => s + x * B[k][j], 0)));
const sub = (A, l) => A.map((r, i) => r.map((x, j) => x - (i === j ? l : 0)));
const tr = (A) => A.reduce((s, r, i) => s + r[i], 0);
const isZero = (M) => M.every((r) => r.every((x) => x === 0));
function charPolyR(A) {   // Faddeev–LeVerrier: c0 = 1, c_k = −tr(A M_k)/k
  const n = A.length; let M = I(n); const c = [1];
  for (let k = 1; k <= n; k++) { const AM = mm(A, M); c.push(-tr(AM) / k); M = AM.map((r, i) => r.map((x, j) => x + (i === j ? c[k] : 0))); }
  return c;
}
function polyFromRoots(rs) { let p = [1]; for (const r of rs) { const q = p.concat([0]); for (let i = 0; i < p.length; i++) q[i + 1] -= r * p[i]; p = q; } return p; }
function intRootsR(A) {   // integer eigenvalues with multiplicity, from the char poly by trial division
  let p = charPolyR(A); const out = [];
  for (let x = -60; x <= 60; x++) for (;;) {
    if (p.length < 2) break;
    const q = [p[0]]; for (let i = 1; i < p.length; i++) q.push(p[i] + q[i - 1] * x);
    if (q[q.length - 1] !== 0) break;
    out.push(x); p = q.slice(0, -1);
  }
  return out;
}
const matOf = (q, name) => q.mats.find((m) => m.name === name).rows;
const srt = (a) => a.slice().sort((x, y) => x - y);
const entriesIn = (M, lo, hi) => M.every((r) => r.every((x) => x >= lo && x <= hi));

function forEachSeed(drill, fn, seeds) { for (const s of seeds || SEEDS) { const q = L.make(drill, s); fn(q, s); } }
const msg = (d, s) => d + ' seed ' + s;

// ---------- drills ----------
test('eig2: integer eigenvalues from tr and det, entries −5..9, b and c ≠ 0', () => {
  forEachSeed('eig2', (q, s) => {
    const A = matOf(q, 'A'); assert.ok(entriesIn(A, -5, 9) && A[0][1] !== 0 && A[1][0] !== 0, msg('eig2', s));
    assert.deepEqual(srt(intRootsR(A)), q.answer, msg('eig2', s));
    assert.equal(q.answer[0] + q.answer[1], tr(A)); assert.equal(q.answer[0] * q.answer[1] + 0, detR(A) + 0);
    assert.match(q.reason, new RegExp('tr = ' + String(tr(A)).replace('-', '−')));
  });
});
test('trdet: tr and det in that order', () => {
  forEachSeed('trdet', (q, s) => { const A = matOf(q, 'A'); assert.ok(entriesIn(A, -5, 9)); assert.deepEqual(q.answer, [tr(A) + 0, detR(A) + 0], msg('trdet', s)); });
});
test('tri3: the three eigenvalues of a triangular, diagonal or block-diagonal matrix', () => {
  forEachSeed('tri3', (q, s) => { const A = matOf(q, 'A'); assert.equal(A.length, 3); assert.ok(entriesIn(A, -5, 9)); assert.deepEqual(srt(intRootsR(A)), q.answer, msg('tri3', s)); });
});
test('rowsum: every row sums to the answer, and (1,…,1) is the eigenvector', () => {
  forEachSeed('rowsum', (q, s) => {
    const A = matOf(q, 'A'); assert.ok(entriesIn(A, -5, 9));
    for (const r of A) assert.equal(r.reduce((a, b) => a + b, 0), q.answer[0], msg('rowsum', s));
    assert.ok(intRootsR(A).includes(q.answer[0]));
  });
});
test('sym2: [[a, b], [b, a]] has a + b and a − b', () => {
  forEachSeed('sym2', (q, s) => {
    const A = matOf(q, 'A'); assert.equal(A[0][0], A[1][1]); assert.equal(A[0][1], A[1][0]); assert.ok(A[0][1] !== 0);
    assert.deepEqual(srt(intRootsR(A)), q.answer, msg('sym2', s)); assert.deepEqual(q.answer, srt([A[0][0] + A[0][1], A[0][0] - A[0][1]]));
  });
});
test('rank: the answer is the rank (or n − rank), computed from minors', () => {
  const seen = { rank: 0, ker: 0, full: 0, low: 0 };
  forEachSeed('rank', (q, s) => {
    const A = matOf(q, 'A'), r = rankR(A), n = A.length, ask = /^Rank/.test(q.prompt);
    assert.ok(entriesIn(A, -5, 9), msg('rank', s));
    assert.equal(q.answer[0], ask ? r : n - r, msg('rank', s)); assert.ok(q.reason.includes('dim Ker = ' + n + ' − ' + r));
    seen[ask ? 'rank' : 'ker']++; seen[r === n ? 'full' : 'low']++;
  });
  assert.ok(seen.rank > atLeast(300) && seen.ker > atLeast(300) && seen.full > atLeast(300) && seen.low > atLeast(300), JSON.stringify(seen));
});
test('diag: yes only when the eigenspaces fill the space (products of A − λI vanish), no for a Jordan block or a rotation', () => {
  const seen = { y: 0, n: 0, rot: 0, jordan: 0 };
  forEachSeed('diag', (q, s) => {
    const A = matOf(q, 'A'), n = A.length; let yes;
    const d = tr(A) ** 2 - 4 * detR(A);
    if (n === 2 && d < 0) { yes = false; assert.equal(intRootsR(A).length, 0); seen.rot++; }
    else if (n === 2 && d > 0 && !Number.isInteger(Math.sqrt(d))) yes = true;   // two distinct real irrational roots (symmetric)
    else {
      const rs = intRootsR(A); assert.equal(rs.length, n, msg('diag', s));
      let P = I(n); for (const l of [...new Set(rs)]) P = mm(P, sub(A, l));
      yes = isZero(P);   // squarefree annihilating polynomial with real roots ⇔ diagonalisable
      if (!yes) seen.jordan++;
    }
    assert.equal(q.answer, yes ? 'y' : 'n', msg('diag', s)); seen[yes ? 'y' : 'n']++;
  });
  assert.ok(seen.y > atLeast(400) && seen.n > atLeast(400) && seen.rot > atLeast(50) && seen.jordan > atLeast(100), JSON.stringify(seen));
});
test('minpoly: the right choice is the smallest product of (X − λ)^e that kills A; the other three are not', () => {
  forEachSeed('minpoly', (q, s) => {
    const A = matOf(q, 'A'), n = A.length, rs = intRootsR(A), distinct = [...new Set(rs)].sort((a, b) => a - b);
    const alg = distinct.map((l) => rs.filter((x) => x === l).length);
    let best = null;
    const rec = (i, e) => {
      if (i === distinct.length) {
        let P = I(n); distinct.forEach((l, k) => { for (let t = 0; t < e[k]; t++) P = mm(P, sub(A, l)); });
        const deg = e.reduce((a, b) => a + b, 0);
        if (isZero(P) && (best === null || deg < best.deg)) best = { e: e.slice(), deg };
        return;
      }
      for (let k = 1; k <= alg[i]; k++) { e[i] = k; rec(i + 1, e); }
    };
    rec(0, []);
    const poly = (e) => { const o = {}; distinct.forEach((l, k) => { o[l] = e[k]; }); return o; };
    const expect = distinct.map((l, k) => (l === 0 ? 'X' : '(X ' + (l < 0 ? '+ ' + -l : '− ' + l) + ')') + (best.e[k] > 1 ? ['', '', '²', '³'][best.e[k]] : '')).join('');
    assert.equal(q.choices[q.answer].text, expect, msg('minpoly', s));
    assert.equal(new Set(q.choices.map((c) => c.text)).size, 4, 'four distinct choices'); assert.equal(q.choices.length, 4);
    q.choices.forEach((c, i) => { if (i !== q.answer) assert.notEqual(c.text, expect); });
  });
});
test('evec: λ with Av = λv, or n when v is not an eigenvector (a good share of both)', () => {
  const seen = { lam: 0, n: 0 };
  forEachSeed('evec', (q, s) => {
    const A = matOf(q, 'A'), v = matOf(q, 'v').map((r) => r[0]), w = A.map((r) => r.reduce((t, x, k) => t + x * v[k], 0));
    assert.ok(v.some((x) => x !== 0) && v.every((x) => Math.abs(x) <= 9));
    const lam = [-60, ...Array.from({ length: 121 }, (_, i) => i - 60)].find((l) => v.every((x, i) => w[i] === l * x));
    if (q.answer === 'n') { assert.equal(lam, undefined, msg('evec', s)); seen.n++; }
    else { assert.equal(q.answer[0], lam, msg('evec', s)); seen.lam++; }
  });
  assert.ok(seen.n > atLeast(300) && seen.lam > atLeast(600), JSON.stringify(seen));
});
test('pow: entries of A^n from repeated products', () => {
  forEachSeed('pow', (q, s) => {
    const A = matOf(q, 'A'), m = /Entry \((\d), (\d)\) of \$A\^\{(\d+)\}\$/.exec(q.prompt); assert.ok(m, q.prompt);
    let P = I(2); for (let i = 0; i < Number(m[3]); i++) P = mm(P, A);
    assert.equal(q.answer[0], P[m[1] - 1][m[2] - 1], msg('pow', s));
  });
});
test('inv: an entry of A^−1 (det ±1) or of A² (Cayley–Hamilton)', () => {
  const seen = { inv: 0, sq: 0 };
  forEachSeed('inv', (q, s) => {
    const A = matOf(q, 'A'), [, i, j, what] = /Entry \((\d), (\d)\) of \$A\^\{(-?\d)\}\$/.exec(q.prompt);
    if (what === '-1') { const d = detR(A); assert.ok(d === 1 || d === -1); const adj = [[A[1][1], -A[0][1]], [-A[1][0], A[0][0]]]; assert.equal(q.answer[0], adj[i - 1][j - 1] / d + 0, msg('inv', s)); seen.inv++; }
    else { assert.equal(q.answer[0], mm(A, A)[i - 1][j - 1] + 0, msg('inv', s)); seen.sq++; }
  });
  assert.ok(seen.inv > atLeast(400) && seen.sq > atLeast(400), JSON.stringify(seen));
});

// ---------- determinism, text, answers ----------
test('a question is the same every time for (drill, seed), and has a one-line reason and plain text', () => {
  for (const d of L.IDS) {
    const a = L.make(d, 12345), b = L.make(d, 12345);
    assert.deepEqual(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(b)));
    assert.ok(a.reason && !a.reason.includes('\n') && a.reason.length < 220, d + ' reason: ' + a.reason);
    assert.ok(a.shown && a.answerText && a.name, d);
    assert.ok(!/[$\\]/.test(a.shown + a.answerText), d + ' plain text: ' + a.shown);
  }
  assert.throws(() => L.make('nope', 1));
});
test('parse: eigenvalues in any order, comma or space, typographic minus, "and"', () => {
  const q = L.make('eig2', 7), [x, y] = q.answer;
  for (const t of [x + ' ' + y, y + ' ' + x, x + ',' + y, x + ', ' + y, y + ' , ' + x, x + ' and ' + y, (x + ' ' + y).replace('-', '−')]) assert.ok(L.check(q, t).ok, t);
  assert.ok(!L.check(q, x + ' ' + (y + 1)).ok); assert.ok(!L.check(q, String(x)).ok); assert.equal(L.check(q, 'abc').value, null); assert.equal(L.check(q, '').value, null);
  assert.equal(L.parse({ kind: 'nums', count: 2 }, '3 −1').join(), '-1,3');
});
test('parse: tr then det keep their order; yes/no; choices; λ or n; single numbers', () => {
  const t = L.make('trdet', 9); assert.ok(L.check(t, t.answer.join(' ')).ok); if (t.answer[0] !== t.answer[1]) assert.ok(!L.check(t, t.answer.slice().reverse().join(' ')).ok);
  const d = L.make('diag', 4); assert.ok(L.check(d, d.answer === 'y' ? 'Yes' : 'no').ok); assert.ok(!L.check(d, d.answer === 'y' ? 'n' : 'y').ok); assert.equal(L.check(d, '7').value, null);
  const m = L.make('minpoly', 3); assert.ok(L.check(m, String(m.answer + 1)).ok); assert.ok(!L.check(m, String(((m.answer + 1) % 4) + 1)).ok); assert.equal(L.check(m, '5').value, null);
  const e = forFirst('evec', (q) => q.answer === 'n'), f = forFirst('evec', (q) => q.answer !== 'n');
  assert.ok(L.check(e, 'n').ok && L.check(e, 'No').ok && !L.check(e, '3').ok); assert.ok(L.check(f, String(f.answer[0])).ok && !L.check(f, 'n').ok);
  const r = L.make('rank', 2); assert.ok(L.check(r, String(r.answer[0])).ok); assert.equal(L.check(r, '1 2').value, null);
});
function forFirst(drill, pred) { for (const s of all(2000)) { const q = L.make(drill, s); if (pred(q)) return q; } throw new Error('none'); }

test('stats per drill: answered, accuracy, average time, best score per length; skips are apart', () => {
  const rounds = [
    { mode: 'LEARN', settings: { lesson: 'linalg-sprint-60', duration: 60 }, score: 2, questions: [
      { op: 'la', drill: 'eig2', correct: true, timeMs: 2000 }, { op: 'la', drill: 'eig2', correct: false, timeMs: 4000 },
      { op: 'la', drill: 'rank', correct: true, timeMs: 3000 }, { op: 'la', drill: 'rank', skipped: true, correct: false, timeMs: 1000 }] },
    { mode: 'LEARN', settings: { lesson: 'linalg-sprint-120', duration: 120 }, score: 9, questions: [] },
    { mode: 'LEARN', settings: { lesson: 'taylor-sprint-60', duration: 60 }, score: 99, questions: [{ op: 'ty' }] }];
  const s = L.stats(rounds);
  assert.equal(s.drill.eig2.n, 2); assert.equal(s.drill.eig2.acc, 0.5); assert.equal(s.drill.eig2.avg, 3000);
  assert.equal(s.drill.rank.n, 1); assert.equal(s.drill.rank.skipped, 1); assert.equal(s.drill.trdet.acc, null);
  assert.deepEqual(s.best, { 60: 2, 120: 9 }); assert.equal(s.n, 3);
});
