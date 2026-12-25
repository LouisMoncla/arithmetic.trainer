/*
 * linalg.js — Learn › Matrix reflexes (#learn/linalg): drills for a linear algebra course, one per method of the
 * "LA2 Foundations" sheet (its 11 sections). Pure logic, no DOM, no eval.
 *
 * A question is rebuilt from (drill, seed): make('eig2', 123) always gives the same matrix, answer, one-line reason and
 * methods. Everything is exact arithmetic (integers and fractions [n, d], never floats), and every generator checks its own
 * answer against the independent tools below before it returns, so a drill can never ask what the engine cannot verify.
 *
 * q.methods = the ways to solve THIS question, best first (what H shows); q.trick = the drill's one-line trick;
 * SECTIONS = the sheet's 11 method boxes, condensed, with the drills that train each.
 *
 * Answer kinds: nums (integers, any order), ordered (integers in order), num, lam (a number, or n), rats (fractions in
 * order), vec (a vector that passes q.test: any multiple of a kernel or eigenvector), poly (a typed polynomial, compared
 * at eight points), yn, choice.
 */
(function () {
  'use strict';
  var AT = typeof window !== 'undefined' ? (window.AT = window.AT || {}) : {};
  var G = typeof module !== 'undefined' ? require('./generator.js') : AT.Generator;

  // ---------- exact integer tools (a matrix is an array of rows) ----------

  function mat(n, f) { var m = [], i, j; for (i = 0; i < n; i++) { m.push([]); for (j = 0; j < n; j++) m[i].push(f(i, j)); } return m; }
  function eye(n) { return mat(n, function (i, j) { return i === j ? 1 : 0; }); }
  function mul(A, B) {
    return A.map(function (row) { return B[0].map(function (_, j) { var s = 0; for (var k = 0; k < row.length; k++) s += row[k] * B[k][j]; return s; }); });
  }
  function shift(A, l) { return A.map(function (row, i) { return row.map(function (x, j) { return i === j ? x - l : x; }); }); }   // A − lI
  function mpow(A, n) { var R = eye(A.length); for (var i = 0; i < n; i++) R = mul(R, A); return R; }
  function matVec(A, v) { return A.map(function (row) { var s = 0; for (var k = 0; k < row.length; k++) s += row[k] * v[k]; return s; }); }
  function trace(A) { var s = 0; for (var i = 0; i < A.length; i++) s += A[i][i]; return s; }
  function transpose(A) { return A[0].map(function (_, j) { return A.map(function (r) { return r[j]; }); }); }
  function isZeroM(M) { return M.every(function (r) { return r.every(function (x) { return x === 0; }); }); }
  function det(A) {
    var n = A.length;
    if (n === 1) return A[0][0];
    if (n === 2) return A[0][0] * A[1][1] - A[0][1] * A[1][0];
    var d = 0;
    for (var j = 0; j < n; j++) d += (j % 2 ? -1 : 1) * A[0][j] * det(A.slice(1).map(function (r) { return r.filter(function (_, k) { return k !== j; }); }));
    return d;
  }
  function minor(A, i, j) { return det(A.filter(function (_, k) { return k !== i; }).map(function (r) { return r.filter(function (_, k) { return k !== j; }); })); }
  // Rank by fraction-free Gaussian elimination: exact on integers.
  function rank(A) {
    var M = A.map(function (r) { return r.slice(); }), rows = M.length, cols = M[0].length, r = 0, c, i, j, p;
    for (c = 0; c < cols && r < rows; c++) {
      p = -1;
      for (i = r; i < rows; i++) if (M[i][c] !== 0) { p = i; break; }
      if (p < 0) continue;
      var t = M[r]; M[r] = M[p]; M[p] = t;
      for (i = r + 1; i < rows; i++) {
        if (M[i][c] === 0) continue;
        var a = M[r][c], b = M[i][c];
        for (j = c; j < cols; j++) M[i][j] = a * M[i][j] - b * M[r][j];
      }
      r++;
    }
    return r;
  }
  // Characteristic polynomial coefficients, highest degree first: x² − tr x + det, x³ − tr x² + (sum of 2×2 principal minors) x − det.
  function charPoly(A) {
    var n = A.length;
    if (n === 2) return [1, -trace(A), det(A)];
    var m2 = 0, i, j;
    for (i = 0; i < 3; i++) for (j = i + 1; j < 3; j++) m2 += A[i][i] * A[j][j] - A[i][j] * A[j][i];
    return [1, -trace(A), m2, -det(A)];
  }
  function evalPoly(p, x) { var s = 0; for (var i = 0; i < p.length; i++) s = s * x + p[i]; return s; }
  function deflate(p, r) { var out = [p[0]], i; for (i = 1; i < p.length - 1; i++) out.push(p[i] + out[i - 1] * r); return out; }   // p / (x − r)
  // Integer eigenvalues with multiplicity, by trying every integer root between −40 and 40. ok: they account for all n.
  function intRoots(A) {
    var p = charPoly(A), roots = [], x;
    for (x = -40; x <= 40; x++) {
      while (p.length > 1 && evalPoly(p, x) === 0) { roots.push(x); p = deflate(p, x); }
    }
    return { roots: roots, ok: roots.length === A.length };
  }
  // Everything the diagonalisation questions need, for a matrix whose eigenvalues are all integers.
  function analyse(A) {
    var n = A.length, r = intRoots(A), distinct = [], info = {};
    if (!r.ok) return { n: n, ok: false };
    r.roots.forEach(function (x) { if (distinct.indexOf(x) < 0) distinct.push(x); });
    distinct.sort(function (a, b) { return a - b; });
    var sum = 0, exps = {};
    distinct.forEach(function (l) {
      var B = shift(A, l), alg = r.roots.filter(function (x) { return x === l; }).length, geo = n - rank(B), k = 1, P = B;
      while (k <= n && rank(P) !== rank(mul(P, B))) { P = mul(P, B); k++; }   // k = size of the largest Jordan block
      info[l] = { alg: alg, geo: geo, minExp: k };
      sum += geo; exps[l] = k;
    });
    return { n: n, ok: true, roots: r.roots, distinct: distinct, info: info, diag: sum === n, minExps: exps };
  }
  // 2×2 over R without needing integer roots: the discriminant decides.
  function diag2(A) {
    var d = Math.pow(trace(A), 2) - 4 * det(A);
    if (d < 0) return false;
    if (d > 0) return true;
    return A[0][1] === 0 && A[1][0] === 0;   // a double root: only the scalar matrices are diagonalisable
  }
  // A v = l v for some number l? Returns l (an integer here), or null.
  function eigenOf(A, v) {
    var w = matVec(A, v), i, k = -1;
    for (i = 0; i < v.length; i++) if (v[i] !== 0) { k = i; break; }
    if (k < 0) return null;
    if (w[k] % v[k] !== 0) return null;
    var l = w[k] / v[k]; if (l === 0) l = 0;   // never −0
    for (i = 0; i < v.length; i++) if (w[i] !== l * v[i]) return null;
    return l;
  }

  // ---------- exact fractions [n, d], d > 0, lowest terms ----------

  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a; }
  function rat(n, d) { if (d === undefined) d = 1; if (d < 0) { n = -n; d = -d; } var g = gcd(n, d) || 1; return [n / g + 0, d / g]; }
  function radd(a, b) { return rat(a[0] * b[1] + b[0] * a[1], a[1] * b[1]); }
  function rsub(a, b) { return rat(a[0] * b[1] - b[0] * a[1], a[1] * b[1]); }
  function rmul(a, b) { return rat(a[0] * b[0], a[1] * b[1]); }
  function rdiv(a, b) { return rat(a[0] * b[1], a[1] * b[0]); }
  function req(a, b) { return a[0] === b[0] && a[1] === b[1]; }
  function rzero(a) { return a[0] === 0; }
  function rText(a) { return sg(a[1] === 1 ? a[0] : a[0] + '/' + a[1]); }
  function ratVec(v) { return v.map(function (x) { return Array.isArray(x) ? x : rat(x, 1); }); }
  function matVecR(A, v) { return A.map(function (row) { var s = rat(0); for (var k = 0; k < row.length; k++) s = radd(s, rmul(rat(row[k]), v[k])); return s; }); }
  // A basis of the kernel, as primitive integer vectors: RREF over the fractions, each free variable set to 1 in turn.
  function nullBasis(A) {
    var m = A.length, n = A[0].length, M = A.map(function (r) { return r.map(function (x) { return rat(x); }); }), piv = [], r = 0, c, i, j;
    for (c = 0; c < n && r < m; c++) {
      var p = -1;
      for (i = r; i < m; i++) if (!rzero(M[i][c])) { p = i; break; }
      if (p < 0) continue;
      var t = M[r]; M[r] = M[p]; M[p] = t;
      var pv = M[r][c]; M[r] = M[r].map(function (x) { return rdiv(x, pv); });
      for (i = 0; i < m; i++) if (i !== r && !rzero(M[i][c])) { var f = M[i][c]; M[i] = M[i].map(function (x, j2) { return rsub(x, rmul(f, M[r][j2])); }); }
      piv.push(c); r++;
    }
    var out = [];
    for (j = 0; j < n; j++) {
      if (piv.indexOf(j) >= 0) continue;
      var v = []; for (i = 0; i < n; i++) v.push(rat(0));
      v[j] = rat(1);
      piv.forEach(function (pc, k) { v[pc] = rsub(rat(0), M[k][j]); });
      var l = 1; v.forEach(function (x) { l = l * x[1] / gcd(l, x[1]); });
      var w = v.map(function (x) { return x[0] * (l / x[1]); }), g = w.reduce(function (a, b) { return gcd(a, b); }, 0) || 1;
      out.push(w.map(function (x) { return x / g + 0; }));
    }
    return out;
  }

  // ---------- random helpers ----------

  function ri(rng, lo, hi) { return lo + Math.floor(rng() * (hi - lo + 1)); }
  function pick(rng, a) { return a[Math.floor(rng() * a.length)]; }
  function shuffle(rng, a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rng() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function inR(M, lo, hi) { return M.every(function (r) { return r.every(function (x) { return x >= lo && x <= hi; }); }); }

  // ---------- display text ----------

  function sg(x) { return String(x).replace(/-/g, '−'); }
  function vecText(v) { return '(' + v.map(function (x) { return Array.isArray(x) ? rText(x) : sg(x); }).join(', ') + ')'; }
  function rowsText(M) { return '(' + M.map(function (r) { return r.map(sg).join(' '); }).join('; ') + ')'; }
  function listText(a) { return a.map(sg).join(', '); }
  function same(a, b) { return a.length === b.length && a.every(function (x, i) { return x === b[i]; }); }
  function sorted(a) { return a.slice().sort(function (x, y) { return x - y; }); }
  function fac(l) { return l === 0 ? 'X' : l < 0 ? '(X + ' + (-l) + ')' : '(X − ' + l + ')'; }
  // (X − 2)² (X + 3): factors by increasing root, exponent as a superscript. tex for maths, text for storage.
  function polyText(exps, tex) {
    return Object.keys(exps).map(Number).sort(function (a, b) { return a - b; }).map(function (l) {
      var e = exps[l], f = 'X' + (l < 0 ? ' + ' + (-l) : l === 0 ? '' : ' − ' + l), sup = e > 1 ? ['', '', '²', '³', '⁴'][e] : '';
      if (l === 0) return tex ? 'X' + (e > 1 ? '^' + e : '') : 'X' + sup;
      return tex ? '(' + f.replace('−', '-') + ')' + (e > 1 ? '^' + e : '') : '(' + f + ')' + sup;
    }).join(tex ? '\\,' : '');
  }
  function quad(tr, dt) {   // X² − 7X + 10
    var s = 'X²';
    if (tr) s += (tr > 0 ? ' − ' : ' + ') + Math.abs(tr) + 'X';
    if (dt) s += (dt < 0 ? ' − ' : ' + ') + Math.abs(dt);
    return s;
  }
  function rootsReason(a, r) { return a === r ? sg(a) + ' (double)' : sg(a) + ' and ' + sg(r); }
  function M(name, how) { return { name: name, how: how }; }
  function AmL(l) { return l === 0 ? 'A' : l < 0 ? 'A + ' + (-l) + 'I' : 'A − ' + l + 'I'; }   // A − λI, without a double minus
  function lin(row, names) {   // 2x + y − z
    var out = '';
    row.forEach(function (c, k) {
      if (c === 0) return;
      var a = Math.abs(c), t = (a === 1 ? '' : a) + names[k];
      out += out ? (c < 0 ? ' − ' : ' + ') + t : (c < 0 ? '−' : '') + t;
    });
    return out || '0';
  }

  // ---------- matrix builders shared by the drills ----------

  // [[a,b],[c,d]] with integer eigenvalues r1, r2, entries −5..9 and b, c ≠ 0.
  function with2(rng, r1, r2) {
    var s = r1 + r2, p = r1 * r2, t, a, b, d, c;
    for (t = 0; t < 400; t++) {
      a = ri(rng, -5, 9); b = ri(rng, -5, 9); d = s - a;
      if (b === 0 || d < -5 || d > 9) continue;
      if ((a * d - p) % b !== 0) continue;
      c = (a * d - p) / b;
      if (c === 0 || c < -5 || c > 9) continue;
      return [[a, b], [c, d]];
    }
    return null;
  }
  function eig2Matrix(rng, allowEqual, lo, hi) {
    lo = lo === undefined ? -4 : lo; hi = hi === undefined ? 6 : hi;
    for (;;) {
      var r1 = ri(rng, lo, hi), r2 = ri(rng, lo, hi);
      if (r1 === r2 && !allowEqual) continue;
      var A = with2(rng, r1, r2);
      if (A) return { A: A, roots: sorted([r1, r2]) };
    }
  }
  function upper(rng, d) { return mat(3, function (i, j) { return i === j ? d[i] : j > i ? ri(rng, -5, 9) : 0; }); }
  function lowerOf(U) { return mat(3, function (i, j) { return U[j][i]; }); }
  function polyAt(A, exps) { var P = eye(A.length); Object.keys(exps).forEach(function (l) { for (var t = 0; t < exps[l]; t++) P = mul(P, shift(A, +l)); }); return P; }
  // 3×3 expansion along a row (kind 'r') or a column ('c'): its text and value.
  function expand(A, kind, k) {
    var terms = [], val = 0, j;
    for (j = 0; j < 3; j++) {
      var i2 = kind === 'r' ? k : j, j2 = kind === 'r' ? j : k, a = A[i2][j2], cf = ((i2 + j2) % 2 ? -1 : 1) * minor(A, i2, j2);
      val += a * cf;
      terms.push(a === 0 ? '0' : sg(a) + '×' + (cf < 0 ? '(' + sg(cf) + ')' : cf));
    }
    return { text: terms.join(' + '), val: val };
  }
  function sarrus(A) {
    var pos = A[0][0] * A[1][1] * A[2][2] + A[0][1] * A[1][2] * A[2][0] + A[0][2] * A[1][0] * A[2][1];
    var neg = A[0][2] * A[1][1] * A[2][0] + A[0][1] * A[1][0] * A[2][2] + A[0][0] * A[1][2] * A[2][1];
    return { pos: pos, neg: neg };
  }
  function zeroLine(A) {   // the row or column of a 3×3 with the most zeros, or null
    var best = null, k, c;
    for (k = 0; k < 3; k++) {
      c = A[k].filter(function (x) { return x === 0; }).length; if (c && (!best || c > best.z)) best = { kind: 'r', k: k, z: c };
      c = A.filter(function (r) { return r[k] === 0; }).length; if (c && (!best || c > best.z)) best = { kind: 'c', k: k, z: c };
    }
    return best;
  }

  // ---------- the sheet's sections and the drills ----------

  var SECTIONS = [
    { n: 1, title: 'Matrix of a map, products', drills: ['map', 'prod'], trick: [
      'Column j of the matrix = the image f(e_j).', '(AB)ᵢⱼ = row i of A × column j of B.', 'AB ≠ BA in general: keep the order.'] },
    { n: 2, title: 'Kernel, rank, rank–nullity', drills: ['rank', 'kerbasis'], trick: [
      'rk A = number of independent rows: drop zero rows and rows that are combinations of the others.', 'dim Ker A = n − rk A (n = columns).',
      'A basis of Ker A: solve AX = 0, put each free parameter to 1 in turn.', 'Square: Ker A = {0} ⇔ rk A = n ⇔ A invertible.'] },
    { n: 3, title: 'Polynomial of a matrix', drills: ['peval'], trick: [
      'P(A) = a₀I + a₁A + …: the constant becomes a₀I.', 'Factored is faster: (X − a)(X − b) gives (A − aI)(A − bI).', 'Annihilating: P(A) = 0.'] },
    { n: 4, title: 'Minimal polynomial', drills: ['minpoly', 'minpolytype'], trick: [
      'Take an annihilating Q (χ, or from §3): P_A divides Q, so list the monic divisors of Q.', 'Drop those missing an eigenvalue: the roots of P_A are exactly Sp(A).',
      'Test the smallest left: the first that annihilates A is P_A.', 'deg P_A = 1 ⇔ A = cI.'] },
    { n: 5, title: 'Eigenvalues', drills: ['eig2', 'charpoly', 'trdet', 'tri3', 'rowsum', 'sym2'], trick: [
      'χ = det(XI − A); Sp(A) = its roots.', '2×2: χ = X² − tr·X + det: guess the roots from their sum and product.', 'Triangular: the diagonal entries.',
      '3×3: expand along a row or column with zeros.', 'Check: sum of the eigenvalues = tr A.'] },
    { n: 6, title: 'Eigenspaces', drills: ['evec', 'eigsp'], trick: [
      'A − λI: subtract λ on the diagonal only.', 'E_λ = Ker(A − λI): solve the system of §2.', 'dim E_λ = n − rk(A − λI).', 'Check: Av = λv for your vector.'] },
    { n: 7, title: 'Diagonalisable or not?', drills: ['diag'], trick: [
      'Shortcut: n distinct eigenvalues in dimension n ⇒ yes.', 'Test A: P_A is a product of distinct factors (X − λ).', 'Test B: Σ dim E_λ = n.',
      'Over R: non-real roots of χ ⇒ no.'] },
    { n: 8, title: 'Diagonalise: P and D', drills: ['diagpd'], trick: [
      'Put a basis of each E_λ as the columns of P.', 'D = diag of the eigenvalues, in the same order as the columns.', 'Check AP = PD column by column: A·pⱼ = λⱼ·pⱼ (no P⁻¹ needed).'] },
    { n: 9, title: 'Powers Aⁿ', drills: ['pow', 'pown'], trick: [
      'A = PDP⁻¹ ⇒ Aⁿ = PDⁿP⁻¹.', '2×2, distinct roots r, s: Aⁿ = aₙA + bₙI, rⁿ = aₙr + bₙ and sⁿ = aₙs + bₙ.', 'If A² = cA then Aⁿ = cⁿ⁻¹A.', 'Check n = 0 (I) and n = 1 (A).'] },
    { n: 10, title: 'Inverse from a polynomial', drills: ['inv', 'invpoly'], trick: [
      'Take P(A) = 0 with P(0) ≠ 0.', 'Move the constant over: A·Q(A) = −P(0)·I.', 'So A⁻¹ = −Q(A)/P(0). If P_A(0) = 0, then 0 is an eigenvalue: not invertible.'] },
    { n: 11, title: 'Kernel lemma and Bézout', drills: ['bezout', 'kernlem', 'symsplit'], trick: [
      'P(f) = 0 with P = P₁P₂ coprime ⇒ E = Ker P₁(f) ⊕ Ker P₂(f).', 'Bézout: find U, V with UP₁ + VP₂ = 1 (constants first: evaluate at a root of P₂, then of P₁).',
      'Then x = U(f)P₁(f)x + V(f)P₂(f)x, the pieces in Ker P₂(f) and Ker P₁(f).'] },
    { n: 12, title: 'Characteristic polynomial χ_A', drills: ['chi3', 'chiblock', 'chicoef', 'similar'], trick: [
      'χ_A(X) = det(XI − A): monic, degree n.', 'For free: χ = Xⁿ − tr(A)Xⁿ⁻¹ + … + (−1)ⁿ det A, so χ(0) = (−1)ⁿ det A.', '2×2: X² − tr·X + det. Triangular: ∏(X − aᵢᵢ).',
      'Block diagonal or block triangular: the product of the χ of the diagonal blocks.', '3×3: expand along the row or column with the most zeros, and factor as you go.',
      'Similar matrices (B = P⁻¹AP) have the same χ. The converse is false.'] },
    { n: 13, title: 'Cayley–Hamilton', drills: ['chred', 'inv3', 'ncand'], trick: [
      'χ_A(A) = 0, so P_A divides χ_A and deg P_A ≤ n.', 'P_A and χ_A have the same roots, with smaller or equal multiplicities in P_A.',
      'Finding P_A: the candidates are the divisors of χ_A containing every eigenvalue at least once; test from the smallest.', '2×2: A² = tr(A)A − det(A)I reduces any power to aA + bI.',
      'Inverse: if det A ≠ 0, isolate I in χ_A(A) = 0.', 'Forbidden: "χ_A(A) = det(AI − A) = 0": the variable of det is a number, not a matrix.'] },
    { n: 14, title: 'Multiplicities and diagonalisability', drills: ['mult', 'splitfield'], trick: [
      'm_λ = multiplicity of λ as a root of χ_A (algebraic).', 'g_λ = dim E_λ = n − rk(A − λI) (geometric).', 'Always 1 ≤ g_λ ≤ m_λ: a simple root is automatically fine.',
      'A is diagonalisable ⇔ χ_A is split over the field and g_λ = m_λ for every multiple root.'] }
  ];
  // One worked example per section (the sheet's own exercises), for the printable method sheet.
  var EXAMPLES = {
    1: { q: 'f(x, y) = (2x + y, x − y): the matrix of f, and f(1, 2).', steps: ['f(e₁) = (2, 1) and f(e₂) = (1, −1): they are the columns, so A = (2 1; 1 −1).', 'f(1, 2) = A·(1, 2) = (2·1 + 1·2, 1·1 − 1·2) = (4, −1).'] },
    2: { q: 'A = (1 0 1; 0 1 1; 1 1 2): rank, dim Ker, a basis of Ker.', steps: ['Row 3 = row 1 + row 2, rows 1 and 2 are independent: rk A = 2.', 'dim Ker A = 3 − 2 = 1.', 'Solve AX = 0 with z = 1: x = −1, y = −1. Ker A = ⟨(−1, −1, 1)⟩.'] },
    3: { q: 'A = (1 2; 0 3), P = X² − 4X + 3: is P annihilating?', steps: ['P = (X − 1)(X − 3), so P(A) = (A − I)(A − 3I).', '(A − I)(A − 3I) = (0 2; 0 2)(−2 2; 0 0) = 0. Yes, P annihilates A.'] },
    4: { q: 'A = (1 1; 0 1): the minimal polynomial.', steps: ['Q = (X − 1)² annihilates A (Section 3). Its monic divisors: 1, X − 1, (X − 1)².', 'The only eigenvalue is 1, so 1 is out. X − 1: A − I ≠ 0, so no.', 'P_A = (X − 1)².'] },
    5: { q: 'A = (4 1; 2 3): the eigenvalues.', steps: ['tr A = 7, det A = 10: χ = X² − 7X + 10 = (X − 2)(X − 5).', 'Sp(A) = {2, 5}. Check: 2 + 5 = 7 = tr A.'] },
    6: { q: 'A = (4 1; 2 3): the eigenspaces.', steps: ['A − 2I = (2 1; 2 1): E₂ = ⟨(1, −2)⟩.', 'A − 5I = (−1 1; 2 −2): E₅ = ⟨(1, 1)⟩.', 'Check: A(1, 1) = (5, 5) = 5·(1, 1).'] },
    7: { q: 'A = (1 1; 0 1): diagonalisable?', steps: ['Test A: P_A = (X − 1)² has a repeated factor: no.', 'Test B: dim E₁ = 2 − rk(A − I) = 1 < 2: no, as well.'] },
    8: { q: 'A = (4 1; 2 3): P and D.', steps: ['Columns of P are the eigenvectors: P = (1 1; −2 1) for the eigenvalues 2 and 5.', 'D = diag(2, 5), in the same order as the columns.', 'Check A·(1, −2) = (2, −4) = 2·(1, −2): AP = PD.'] },
    9: { q: 'A = (2 1; 1 2): Aⁿ.', steps: ['The roots of P_A are 1 and 3: 3ⁿ = 3aₙ + bₙ and 1 = aₙ + bₙ, so aₙ = (3ⁿ − 1)/2 and bₙ = (3 − 3ⁿ)/2.', 'Aⁿ = aₙA + bₙI = ½(3ⁿ + 1, 3ⁿ − 1; 3ⁿ − 1, 3ⁿ + 1). Check n = 1: A.'] },
    10: { q: 'A = (2 1; 1 2) with A² − 4A + 3I = 0: A⁻¹.', steps: ['Move the constant: A(4I − A) = 3I.', 'A⁻¹ = ⅓(4I − A) = ⅓(2 −1; −1 2). Check: A·A⁻¹ = I.'] },
    11: { q: 'Bézout for X − 1 and X − 3, then split x = (1, 0) for A = (2 1; 1 2).', steps: ['At X = 3: U·2 = 1, so U = ½. At X = 1: V·(−2) = 1, so V = −½.', 'x = ½(A − I)x − ½(A − 3I)x = ½(1, 1) + ½(1, −1).', '½(1, 1) ∈ E₃ and ½(1, −1) ∈ E₁.'] },
    12: { q: 'A = (0 1 0; 0 0 1; 6 −11 6): χ_A.', steps: ['Expand det(XI − A) along the first column: χ = X³ − 6X² + 11X − 6.', 'Check that 1, 2, 3 are roots: χ = (X − 1)(X − 2)(X − 3).', 'Check with the trace: 6 = 1 + 2 + 3.'] },
    13: { q: 'A = (1 2; 3 4): A³ as aA + bI.', steps: ['tr A = 5 and det A = −2, so A² = 5A + 2I.', 'A³ = 5A² + 2A = 5(5A + 2I) + 2A = 27A + 10I.', 'Check: A³ = (37 54; 81 118), and the eigenvalues (5 ± √33)/2 were never needed.'] },
    14: { q: 'A = (2 1 1; 1 2 1; 1 1 2): diagonalisable?', steps: ['tr = 6 = 1 + 1 + 4 and det = 4, so χ = (X − 1)²(X − 4) and m₁ = 2.', 'g₁ = 3 − rk(A − I) = 3 − rk J = 2 = m₁: the double root is fine.', 'The root 4 is simple: A is diagonalisable.'] }
  };
  SECTIONS.forEach(function (s) { s.example = EXAMPLES[s.n]; });
  var DRILL_NAMES = {
    map: ['Matrix of a map', 'column j = f(e_j)'], prod: ['Products', 'row × column, AB ≠ BA'],
    rank: ['Rank and kernel dimension', 'rank–nullity'], kerbasis: ['Basis of a kernel', 'free parameter = 1'],
    peval: ['Polynomial of a matrix', 'factored form, annihilating?'], minpoly: ['Minimal polynomial', 'divisors of χ'],
    eig2: ['Eigenvalues 2×2', 'tr = sum, det = product'], charpoly: ['Type χ_A', 'X² − tr·X + det, or the diagonal product'], minpolytype: ['Type P_A', 'eigenvalues, then the exponents'], trdet: ['Trace and determinant', '2×2 and 3×3'], tri3: ['Triangular and block 3×3', 'read the diagonal'],
    rowsum: ['Row sums', 'rows sum to s, so s is an eigenvalue'], sym2: ['[[a, b], [b, a]]', 'a + b and a − b'],
    evec: ['Eigenvector check', 'Av = λv, or n'], eigsp: ['Eigenspaces', 'Ker(A − λI)'], diag: ['Diagonalisable?', 'yes or no over R'],
    diagpd: ['Diagonalise: P and D', 'AP = PD column by column'], pow: ['Powers', 'diagonal, A² = cA, unipotent'], pown: ['Aⁿ = aₙA + bₙI', 'solve rⁿ = aₙr + bₙ'],
    inv: ['Inverse and Cayley–Hamilton', '2×2'], invpoly: ['Inverse from a polynomial', 'A⁻¹ = −Q(A)/P(0)'],
    bezout: ['Bézout', 'evaluate at a root'], kernlem: ['Kernel lemma: split x', 'x = U P₁(f)x + V P₂(f)x'], symsplit: ['Symmetric + antisymmetric', 'τ² = Id'],
    chi3: ['χ_A of a 3×3', 'expand along the zeros, factor as you go'], chiblock: ['χ_A of a block matrix', 'the product of the blocks'], chicoef: ['tr and det from χ_A', 'the coefficients for free'], similar: ['Similar or not?', 'same χ is necessary, not enough'],
    chred: ['Aⁿ from A² = tr·A − det·I', 'reduce to aA + bI, any 2×2'], inv3: ['3×3 inverse from χ_A', 'isolate I in χ(A) = 0'], ncand: ['Candidates for P_A', 'exponents up to the multiplicity'],
    mult: ['Multiplicities m and g', 'm from χ, g = n − rk(A − λI)'], splitfield: ['Over R and over C', 'split? diagonalisable?']
  };
  var TRICK = {
    map: 'Plug e_j into f: the images are the columns. For f(v), plugging in directly is quicker than building the matrix.',
    prod: 'Row of A times column of B. A and B commute when one is a polynomial in the other (B = pA + qI).',
    rank: 'Count the independent rows: spot a row that is a multiple or a sum of others. Then dim Ker = n − rank.',
    kerbasis: 'Solve AX = 0: drop the dependent rows, set the free variable to 1, read the others.',
    peval: 'Factored form: P(A) = (A − aI)(A − bI)… . P annihilates A exactly when P_A divides P.',
    minpoly: 'Start from the eigenvalues: each appears once, then raise the exponent for each bigger Jordan block. Scalar matrix: degree 1.',
    eig2: 'Look for two numbers with sum tr and product det.', charpoly: '2×2: X² − tr·X + det. Triangular: the product of the (X − diagonal entry). Block-diagonal: the product of the blocks.',
    minpolytype: 'Every eigenvalue is a root; raise the exponent to the size of its biggest Jordan block. Scalar matrix: X − c.', trdet: 'tr = diagonal sum; 2×2 det = ad − bc; 3×3: expand along a row or column with zeros, else Sarrus.',
    tri3: 'Triangular: the diagonal. Block-diagonal: the eigenvalues of each block.', rowsum: 'All rows sum to s ⇒ A(1,…,1) = s(1,…,1): s is an eigenvalue.',
    sym2: 'Eigenvectors (1, 1) and (1, −1): a + b and a − b.', evec: 'Compute Av and compare with v: the same factor on every entry means eigenvector.',
    eigsp: 'Subtract λ on the diagonal, solve (A − λI)X = 0 with the free variable at 1. dim E_λ = n − rk(A − λI).',
    diag: 'n distinct eigenvalues: yes. Repeated: compare dim E_λ with the multiplicity (or look for a repeated factor in P_A). Non-real roots: no over R.',
    diagpd: 'Each column of P is an eigenvector; D lists the eigenvalues in the same order. Check A·column = λ·column.',
    pow: 'Diagonal: power the diagonal. Rank 1: A² = (tr A)·A. [[1, k], [0, 1]]ⁿ = [[1, nk], [0, 1]].',
    pown: 'Aⁿ = aₙA + bₙI: aₙ = (rⁿ − sⁿ)/(r − s), bₙ = rⁿ − aₙr. For n = 2: a₂ = tr, b₂ = −det.',
    inv: 'Cayley–Hamilton: A² = tr·A − det·I, so A⁻¹ = (tr·I − A)/det.', invpoly: 'From A² + pA + qI = 0: A(A + pI) = −qI, so A⁻¹ = −(A + pI)/q. If P_A(0) = 0: not invertible.',
    bezout: 'Evaluate U P₁ + V P₂ = 1 at the root of P₂ to get U, at the root of P₁ to get V.',
    kernlem: 'x = [1/(r − s)](A − sI)x − [1/(r − s)](A − rI)x: the first piece is in E_r, the second in E_s.',
    symsplit: 'τ² = Id, so Bézout for X − 1 and X + 1: M = ½(M + Mᵀ) + ½(M − Mᵀ).',
    chi3: 'Expand det(XI − A) along the row or column with two zeros, then look for an integer root and divide. Check: coefficient of X² = −tr, constant = −det.',
    chiblock: 'Block-diagonal or block-triangular: multiply the χ of the diagonal blocks (X² − tr·X + det for a 2×2 block).',
    chicoef: 'The coefficient of Xⁿ⁻¹ is −tr A and χ(0) = (−1)ⁿ det A.', similar: 'Different χ (or tr, det): not similar. Same χ: compare rk(A − λI): a scalar matrix is similar only to itself.',
    chred: 'A² = tr·A − det·I; each multiplication by A: a′ = tr·a + b, b′ = −det·a. No eigenvalues needed.',
    inv3: 'From χ(A) = 0: A(A² + c₂A + c₁I) = −c₀I, so A⁻¹ = −(A² + c₂A + c₁I)/c₀.', ncand: 'Each eigenvalue appears with an exponent from 1 to its multiplicity: multiply the multiplicities.',
    mult: 'm: the multiplicity in χ. g = n − rk(A − λI). Always 1 ≤ g ≤ m; diagonalisable iff g = m for every multiple root (χ split).',
    splitfield: 'Split over R: no non-real root (a quadratic factor with negative discriminant, or X³ = k). Over C every χ is split; with distinct roots A is diagonalisable.'
  };
  var DRILLS = [];
  SECTIONS.forEach(function (s) { s.drills.forEach(function (d) { DRILLS.push([d, DRILL_NAMES[d][0], DRILL_NAMES[d][1], s.n]); }); });
  var IDS = DRILLS.map(function (d) { return d[0]; });
  var NAME = { chain: 'Exam chain' }; DRILLS.forEach(function (d) { NAME[d[0]] = d[1]; });

  var GEN = {};

  // ---- §1 ----
  GEN.map = function (rng) {
    for (;;) {
      var n = rng() < 0.6 ? 2 : 3, A = mat(n, function () { return ri(rng, -2, 3); }), names = n === 2 ? ['x', 'y'] : ['x', 'y', 'z'];
      if (A.some(function (r) { return r.every(function (x) { return x === 0; }); })) continue;
      var f = 'f(' + names.join(', ') + ') = (' + A.map(function (r) { return lin(r, names); }).join(', ') + ')', col = rng() < 0.5, j, v, ans, prompt, meth, why;
      if (col) {
        j = ri(rng, 0, n - 1); ans = A.map(function (r) { return r[j]; });
        prompt = f + '. Type column ' + (j + 1) + ' of the matrix of f';
        why = 'column ' + (j + 1) + ' = f(e' + (j + 1) + ') = ' + vecText(ans);
        meth = [M('Plug in e' + (j + 1), 'f(' + vecText(names.map(function (_, k) { return k === j ? 1 : 0; })) + ') = ' + vecText(ans) + ': that is column ' + (j + 1)),
          M('Read the coefficients', 'column ' + (j + 1) + ' = the coefficient of ' + names[j] + ' in each component: ' + vecText(ans))];
      } else {
        v = A.map(function () { return ri(rng, -2, 3); }); if (v.every(function (x) { return x === 0; })) v[0] = 1;
        ans = matVec(A, v);
        prompt = f + '. Type f' + vecText(v);
        why = 'f' + vecText(v) + ' = ' + vecText(ans);
        meth = [M('Plug in directly', 'substitute ' + names.map(function (nm, k) { return nm + ' = ' + sg(v[k]); }).join(', ') + ' in each component: ' + vecText(ans)),
          M('Build the matrix', 'columns f(e_j): A = ' + rowsText(A) + ', then A·v = ' + vecText(ans))];
      }
      return { kind: 'ordered', count: n, mats: [], prompt: prompt, answer: ans, reason: why, methods: meth, data: { A: A } };
    }
  };

  GEN.prod = function (rng) {
    var A = mat(2, function () { return ri(rng, -3, 4); }), B, polyB = rng() < 0.5, p = ri(rng, 1, 2) * (rng() < 0.5 ? 1 : -1), q = ri(rng, -3, 3);
    if (polyB) B = mat(2, function (i, j) { return p * A[i][j] + (i === j ? q : 0); }); else B = mat(2, function () { return ri(rng, -3, 4); });
    var AB = mul(A, B), BA = mul(B, A);
    if (rng() < 0.5) {
      var i = ri(rng, 0, 1), j = ri(rng, 0, 1), terms = A[i].map(function (x, k) { return sg(x) + '·' + (B[k][j] < 0 ? '(' + sg(B[k][j]) + ')' : B[k][j]); }).join(' + ');
      return { kind: 'num', count: 1, mats: [{ name: 'A', rows: A }, { name: 'B', rows: B }], prompt: 'Entry (' + (i + 1) + ', ' + (j + 1) + ') of $AB$', answer: [AB[i][j]],
        reason: 'row ' + (i + 1) + ' of A × column ' + (j + 1) + ' of B = ' + terms + ' = ' + sg(AB[i][j]), methods: [M('Row × column', terms + ' = ' + sg(AB[i][j])), M('Whole product', 'AB = ' + rowsText(AB) + ', then read entry (' + (i + 1) + ', ' + (j + 1) + ')')],
        check: function () { return mul(A, B)[i][j] === AB[i][j]; } };
    }
    var comm = JSON.stringify(AB) === JSON.stringify(BA);
    var meth = [M('Compute AB and BA', 'AB = ' + rowsText(AB) + ', BA = ' + rowsText(BA) + (comm ? ': equal' : ': different')),
      M('Look for B = pA + qI', polyB ? 'B = ' + sg(p) + 'A ' + (q < 0 ? '− ' : '+ ') + Math.abs(q) + 'I: a polynomial in A, so they commute' : 'B is not of the form pA + qI, so do not expect it')];
    if (polyB) meth.reverse();
    return { kind: 'yn', count: 1, mats: [{ name: 'A', rows: A }, { name: 'B', rows: B }], prompt: 'Do $A$ and $B$ commute ($AB = BA$)?', answer: comm ? 'y' : 'n',
      reason: comm ? 'AB = BA = ' + rowsText(AB) : 'AB = ' + rowsText(AB) + ' ≠ BA = ' + rowsText(BA), methods: meth };
  };

  // ---- §2 ----
  // A rank-r matrix built from r base rows (and, when low is true, with r < n). Returns rows and a note per dependent row.
  function rankDraw(rng, low) {
    for (var t = 0; t < 500; t++) {
      var n = rng() < 0.75 ? 3 : 2, w = n === 3 ? [1, 1, 2, 2, 3, 3, 3] : [1, 2, 2], r = pick(rng, w), rows, notes = [], i, j;
      if (low && r === n) continue;
      var perm = shuffle(rng, n === 3 ? [0, 1, 2] : [0, 1]), baseRows = [];
      for (i = 0; i < r; i++) baseRows.push(Array.apply(null, Array(n)).map(function () { return ri(rng, -3, 5); }));
      if (rank(baseRows) !== r) continue;
      rows = new Array(n);
      for (i = 0; i < r; i++) rows[perm[i]] = baseRows[i];
      var ok = true;
      for (i = r; i < n; i++) {
        var co = baseRows.map(function () { return ri(rng, -2, 2); });
        if (co.every(function (c) { return c === 0; }) || (r > 1 && co.filter(function (c) { return c !== 0; }).length < (rng() < 0.6 ? 2 : 1))) { ok = false; break; }
        var row = Array.apply(null, Array(n)).map(function () { return 0; });
        co.forEach(function (c, k) { for (j = 0; j < n; j++) row[j] += c * baseRows[k][j]; });
        rows[perm[i]] = row;
        var parts = [];
        co.forEach(function (c, k) { if (c) parts.push((c === 1 ? '' : c === -1 ? '−' : sg(c) + '·') + 'row ' + (perm[k] + 1)); });
        notes.push('row ' + (perm[i] + 1) + ' = ' + parts.join(' + ').replace(/\+ −/g, '− '));
      }
      if (!ok || !inR(rows, -5, 9)) continue;
      if (r === n && det(rows) === 0) continue;
      if (rank(rows) !== r) continue;
      if (r < n && rows.some(function (x) { return x.every(function (v) { return v === 0; }); })) continue;   // no zero row: too easy
      return { rows: rows, r: r, n: n, notes: notes };
    }
    throw new Error('rank draw failed');
  }
  GEN.rank = function (rng) {
    var d = rankDraw(rng, false), rows = d.rows, r = d.r, n = d.n, ask = rng() < 0.5 ? 'rank' : 'ker';
    var why = (r === n ? 'det = ' + sg(det(rows)) + ' ≠ 0' : d.notes.join(', ')) + ' → rank ' + r + ', dim Ker = ' + n + ' − ' + r + ' = ' + (n - r);
    var meth = r === n
      ? [M('Determinant', 'det = ' + sg(det(rows)) + ' ≠ 0, so the rows are independent: rank ' + n), M('Row-reduce', 'no row disappears: rank ' + n)]
      : [M('Spot the dependent row', d.notes.join(', ') + ': the others are independent, rank ' + r), M('Row-reduce', 'eliminate; ' + r + ' non-zero row' + (r > 1 ? 's' : '') + ' left')];
    meth.push(M('Rank–nullity', 'dim Ker = n − rk = ' + n + ' − ' + r + ' = ' + (n - r)));
    return { kind: 'num', count: 1, mats: [{ name: 'A', rows: rows }], prompt: ask === 'rank' ? 'Rank of $A$' : 'dim Ker $A$', answer: [ask === 'rank' ? r : n - r], reason: why, methods: meth,
      check: function () { return rank(rows) === r; } };
  };
  GEN.kerbasis = function (rng) {
    var d = rankDraw(rng, true), A = d.rows, n = d.n, basis = nullBasis(A), v = basis[0];
    var test = function (x) { return x.some(function (c) { return !rzero(c); }) && matVecR(A, x).every(rzero); };
    return { kind: 'vec', count: n, mats: [{ name: 'A', rows: A }], prompt: 'Type a non-zero vector of Ker $A$ (any one will do)', answer: v, test: test,
      reason: 'rank ' + d.r + ', dim Ker = ' + (n - d.r) + '; free variable set to 1: basis ' + basis.map(vecText).join(', '),
      methods: [M('Drop the dependent row, free variable = 1', (d.notes[0] ? d.notes[0] + ' (drop it). ' : '') + 'solve AX = 0, free variable(s) set to 1: ' + basis.map(vecText).join(', ')),
        M('Row-reduce AX = 0', 'express the pivot variables in the free ones: basis ' + basis.map(vecText).join(', ')), M('Check', 'A·' + vecText(v) + ' = 0')],
      check: function () { return test(ratVec(v)) && matVec(A, v).every(function (x) { return x === 0; }); } };
  };

  // ---- §3 ----
  function builderFor(rng, kinds) {   // a matrix with integer eigenvalues, of a named shape
    var c = pick(rng, kinds), A;
    if (c === 'scalar2') { var s = ri(rng, -3, 5); A = mat(2, function (i, j) { return i === j ? s : 0; }); }
    else if (c === 'scalar3') { var s3 = ri(rng, -3, 5); A = mat(3, function (i, j) { return i === j ? s3 : 0; }); }
    else if (c === 'jordan2') { var a = ri(rng, -3, 5); A = [[a, pick(rng, [1, 2, -1])], [0, a]]; }
    else if (c === 'distinct2') A = eig2Matrix(rng, false).A;
    else if (c === 'repeat3') { var v = ri(rng, -3, 5), w = ri(rng, -3, 5); A = mat(3, function (i, j) { return i === j ? (i < 2 ? v : w) : 0; }); }
    else if (c === 'jordan3') { var a3 = ri(rng, -3, 5), b3 = ri(rng, -3, 5); A = [[a3, 1, 0], [0, a3, 0], [0, 0, b3]]; if (rng() < 0.4) A = [[a3, 1, 0], [0, a3, 1], [0, 0, a3]]; }
    else A = upper(rng, shuffle(rng, [-3, -2, -1, 1, 2, 3, 4]).slice(0, 3));
    return { A: A, shape: c };
  }
  GEN.peval = function (rng) {
    for (var t = 0; t < 200; t++) {
      var A = builderFor(rng, ['scalar2', 'jordan2', 'distinct2', 'repeat3', 'jordan3', 'distinct3']).A, an = analyse(A);
      if (!an.ok) continue;
      var truth = {}; an.distinct.forEach(function (l) { truth[l] = an.minExps[l]; });
      var P = JSON.parse(JSON.stringify(truth)), kind = rng() < 0.5 ? 'yn' : 'entry', l0 = pick(rng, an.distinct), how = rng();
      if (how < 0.3) { if (P[l0] > 1) P[l0]--; else if (an.distinct.length > 1) delete P[l0]; else P[l0]++; }
      else if (how < 0.5) P[l0]++;
      else if (how < 0.6 && an.distinct.length > 1) delete P[l0];
      var ann = an.distinct.every(function (l) { return (P[l] || 0) >= an.minExps[l]; });
      var Q = polyAt(A, P), ptxt = polyText(P, false);
      if (!Object.keys(P).length) continue;
      var meth = [M('Compare with P_A', 'P_A = ' + polyText(truth, false) + (ann ? ' divides P = ' + ptxt + ': annihilating' : ' does not divide P = ' + ptxt + ': not annihilating')),
        M('Multiply the factors', Object.keys(P).map(Number).sort(function (a, b) { return a - b; }).map(function (l) { return '(' + AmL(l) + ')' + (P[l] > 1 ? '^' + P[l] : ''); }).join('') + ' = ' + (isZeroM(Q) ? '0' : rowsText(Q)))];
      if (kind === 'yn') {
        return { kind: 'yn', count: 1, mats: [{ name: 'A', rows: A }], prompt: 'P = ' + ptxt + '. Is $P$ an annihilating polynomial of $A$ ($P(A) = 0$)?', answer: ann ? 'y' : 'n',
          reason: 'P(A) = ' + (isZeroM(Q) ? '0' : rowsText(Q)) + (ann ? ': yes, P_A | P' : ': no'), methods: meth, check: function () { return isZeroM(Q) === ann; } };
      }
      if (isZeroM(Q)) continue;
      var i = ri(rng, 0, A.length - 1), j = ri(rng, 0, A.length - 1);
      return { kind: 'num', count: 1, mats: [{ name: 'A', rows: A }], prompt: 'P = ' + ptxt + '. Entry (' + (i + 1) + ', ' + (j + 1) + ') of $P(A)$', answer: [Q[i][j]],
        reason: 'P(A) = ' + Object.keys(P).map(Number).sort(function (a, b) { return a - b; }).map(function (l) { return '(' + AmL(l) + ')' + (P[l] > 1 ? '^' + P[l] : ''); }).join('') + ' = ' + rowsText(Q),
        methods: [meth[1], M('Expand P', 'multiply out P in powers of A (constant × I), then add')] };
    }
    throw new Error('peval: no draw');
  };

  // ---- §4 ----
  GEN.minpoly = function (rng) {
    for (var t = 0; t < 200; t++) {
      var b = builderFor(rng, ['scalar2', 'jordan2', 'distinct2', 'repeat3', 'jordan3', 'distinct3', 'scalar3']), A = b.A, an = analyse(A);
      if (!an.ok) continue;
      var truth = {}; an.distinct.forEach(function (l) { truth[l] = an.minExps[l]; });
      var chi = {}; an.distinct.forEach(function (l) { chi[l] = an.info[l].alg; });
      var cands = [polyText(truth, false)], pool = [];
      var addC = function (e) { var k = polyText(e, false); if (cands.indexOf(k) < 0 && pool.every(function (x) { return x.k !== k; })) pool.push({ k: k, e: e }); };
      addC(chi);
      an.distinct.forEach(function (l) {
        var e1 = JSON.parse(JSON.stringify(truth)); if (e1[l] > 1) { e1[l]--; addC(e1); }
        var e2 = JSON.parse(JSON.stringify(truth)); e2[l]++; addC(e2);
        var e3 = JSON.parse(JSON.stringify(truth)); delete e3[l]; if (Object.keys(e3).length) addC(e3);
        var e4 = {}; Object.keys(truth).forEach(function (m) { e4[+m === l ? -l : m] = truth[m]; }); addC(e4);
      });
      if (pool.length < 3) continue;
      var chosen = shuffle(rng, pool).slice(0, 3), opts = shuffle(rng, [{ k: cands[0], e: truth, right: true }].concat(chosen));
      var correct = opts.findIndex(function (o) { return o.right; });
      var sameAsChi = same(Object.keys(truth).map(function (k) { return truth[k]; }), Object.keys(chi).map(function (k) { return chi[k]; }));
      var why = 'largest Jordan block per eigenvalue: ' + an.distinct.map(function (l) { return sg(l) + ' → ' + an.minExps[l]; }).join(', ') + ' → P = ' + polyText(truth, false) + (sameAsChi ? ' (= χ)' : ', χ = ' + polyText(chi, false));
      // the divisors of χ that contain every eigenvalue, smallest first, tested until one kills A
      var divs = [], rec = function (i, e) {
        if (i === an.distinct.length) { divs.push(e.slice()); return; }
        for (var k = 1; k <= an.info[an.distinct[i]].alg; k++) { e[i] = k; rec(i + 1, e); }
      };
      rec(0, []);
      divs.sort(function (x, y) { return x.reduce(function (a, c) { return a + c; }, 0) - y.reduce(function (a, c) { return a + c; }, 0); });
      var steps = [];
      for (var d = 0; d < divs.length; d++) {
        var ex = {}; an.distinct.forEach(function (l, i) { ex[l] = divs[d][i]; });
        var z = isZeroM(polyAt(A, ex)); steps.push(polyText(ex, false) + (z ? ' kills A' : ' ≠ 0'));
        if (z) break;
      }
      var meth = [];
      if (b.shape === 'scalar2' || b.shape === 'scalar3') meth.push(M('Scalar matrix', 'A = ' + sg(A[0][0]) + 'I, so deg P_A = 1: P_A = ' + fac(A[0][0])));
      meth.push(M('Divisors of χ, smallest first', 'χ = ' + polyText(chi, false) + '; keep the divisors with every eigenvalue: ' + steps.join('; ')));
      meth.push(M('Jordan blocks', 'exponent of each λ = size of its largest block: ' + an.distinct.map(function (l) { return sg(l) + ' → ' + an.minExps[l]; }).join(', ')));
      return { kind: 'choice', count: 1, mats: [{ name: 'A', rows: A }], prompt: 'Minimal polynomial $P_A$?', answer: correct,
        choices: opts.map(function (o) { return { tex: polyText(o.e, true), text: polyText(o.e, false) }; }), reason: why, methods: meth };
    }
    throw new Error('minpoly drill: no draw');
  };

  // ---- typed polynomials (§4, §5): χ_A and P_A as an expression in x ----
  function pmulC(a, b) { var o = new Array(a.length + b.length - 1).fill(0); a.forEach(function (x, i) { b.forEach(function (y, j) { o[i + j] += x * y; }); }); return o; }
  function polyCoeffs(exps) { var p = [1]; Object.keys(exps).forEach(function (l) { for (var t = 0; t < exps[l]; t++) p = pmulC(p, [1, -Number(l)]); }); return p.map(function (x) { return x + 0; }); }   // highest degree first
  function polyExpanded(c) {   // X² − 7X + 10
    var d = c.length - 1, out = '';
    c.forEach(function (a, i) {
      var deg = d - i; if (a === 0) return;
      var ab = Math.abs(a), t = (deg > 0 && ab === 1 ? '' : ab) + (deg > 0 ? 'X' + (deg > 1 ? ['', '', '²', '³', '⁴', '⁵'][deg] : '') : '');
      out += out ? (a < 0 ? ' − ' : ' + ') + t : (a < 0 ? '−' : '') + t;
    });
    return out || '0';
  }
  GEN.charpoly = function (rng) {
    var shape = pick(rng, ['two', 'two', 'tri', 'block']), A, roots;
    if (shape === 'two') { var e = eig2Matrix(rng, rng() < 0.1); A = e.A; roots = e.roots; }
    else if (shape === 'tri') { var d = [ri(rng, -4, 6), ri(rng, -4, 6), ri(rng, -4, 6)]; A = rng() < 0.5 ? upper(rng, d) : lowerOf(upper(rng, d)); roots = d; }
    else { var e2 = eig2Matrix(rng, false), x = ri(rng, -4, 6); A = mat(3, function (i, j) { return i < 2 && j < 2 ? e2.A[i][j] : i === 2 && j === 2 ? x : 0; }); roots = e2.roots.concat([x]); }
    var ex = {}; roots.forEach(function (l) { ex[l] = (ex[l] || 0) + 1; });
    var co = polyCoeffs(ex), chk = charPoly(A);
    if (!same(co, chk.map(function (x) { return x + 0; }))) throw new Error('charpoly self-check');
    var factored = polyText(ex, false), tr = trace(A), dt = det(A), n = A.length;
    var meth = n === 2
      ? [M('tr and det', 'χ = X² − tr·X + det = ' + quad(tr, dt) + ' (tr = ' + sg(tr) + ', det = ' + sg(dt) + ')'), M('From the roots', 'the roots are ' + listText(sorted(roots)) + ': χ = ' + factored)]
      : shape === 'tri'
        ? [M('Triangular: the diagonal', 'χ = ∏(X − aᵢᵢ) = ' + factored), M('Expand det(XI − A)', 'XI − A is triangular too: the product of the diagonal ' + roots.map(function (l) { return fac(l); }).join(''))]
        : [M('Block-diagonal', 'χ = χ_block × (X − ' + sg(roots[2]) + ') where the 2×2 block has tr ' + sg(trace(e2.A)) + ' and det ' + sg(det(e2.A)) + ': ' + factored), M('Expand along the zero row/column', 'the factor (X − ' + sg(roots[2]) + ') splits off')];
    meth.push(M('Check', 'the coefficient of X' + (n === 2 ? '' : '²') + ' is −tr = ' + sg(-tr) + (n === 3 ? ' and the constant term is −det = ' + sg(-dt) : '')));
    return { kind: 'poly', count: 1, mats: [{ name: 'A', rows: A }], prompt: 'Type $\\chi_A$ as an expression in x (for example x^2-7x+10, or a product)', answer: co, reason: 'χ = ' + polyExpanded(co) + ' = ' + factored, methods: meth };
  };
  GEN.minpolytype = function (rng) {
    for (var t = 0; t < 200; t++) {
      var b = builderFor(rng, ['scalar2', 'jordan2', 'distinct2', 'repeat3', 'jordan3', 'distinct3', 'scalar3']), A = b.A, an = analyse(A);
      if (!an.ok) continue;
      var truth = {}; an.distinct.forEach(function (l) { truth[l] = an.minExps[l]; });
      var chi = {}; an.distinct.forEach(function (l) { chi[l] = an.info[l].alg; });
      var co = polyCoeffs(truth);
      if (!isZeroM(polyAt(A, truth))) throw new Error('minpolytype self-check');
      var meth = [];
      if (b.shape === 'scalar2' || b.shape === 'scalar3') meth.push(M('Scalar matrix', 'A = ' + sg(A[0][0]) + 'I, so deg P_A = 1: P_A = ' + fac(A[0][0])));
      meth.push(M('Eigenvalues, then the exponents', 'each eigenvalue is a root: ' + an.distinct.map(function (l) { return sg(l) + ' (exponent ' + an.minExps[l] + ')'; }).join(', ') + ' → ' + polyText(truth, false)));
      meth.push(M('Divisors of χ', 'χ = ' + polyText(chi, false) + '; test the smallest divisor that contains every eigenvalue, then the next'));
      return { kind: 'poly', count: 1, mats: [{ name: 'A', rows: A }], prompt: 'Type the minimal polynomial $P_A$ as an expression in x', answer: co, reason: 'largest Jordan block per eigenvalue: ' + an.distinct.map(function (l) { return sg(l) + ' → ' + an.minExps[l]; }).join(', ') + ' → P = ' + polyText(truth, false), methods: meth };
    }
    throw new Error('minpolytype: no draw');
  };

  // ---- §5 ----
  GEN.eig2 = function (rng) {
    var e = eig2Matrix(rng, rng() < 0.12), A = e.A, tr = trace(A), dt = det(A), r1 = e.roots[0], r2 = e.roots[1];
    var meth = r1 === r2
      ? [M('Double root', 'tr² − 4 det = 0, so the root is tr/2 = ' + sg(r1)), M('Characteristic polynomial', 'χ = ' + quad(tr, dt) + ' = ' + fac(r1) + '²')]
      : [M('Sum and product', 'two numbers with sum ' + sg(tr) + ' and product ' + sg(dt) + ': ' + rootsReason(r1, r2)),
        M('Characteristic polynomial', 'χ = ' + quad(tr, dt) + ' = ' + fac(r1) + fac(r2) + ' (roots by the discriminant if you cannot see them)')];
    meth.push(M('Check', sg(r1) + ' + ' + sg(r2) + ' = ' + sg(tr) + ' = tr A'));
    return { kind: 'nums', count: 2, mats: [{ name: 'A', rows: A }], prompt: 'Eigenvalues of $A$', answer: e.roots,
      reason: 'tr = ' + sg(tr) + ', det = ' + sg(dt) + ' → ' + rootsReason(r1, r2), methods: meth, check: function () { return same(sorted(intRoots(A).roots), e.roots); } };
  };

  GEN.trdet = function (rng) {
    var n = rng() < 0.5 ? 2 : 3, lo = n === 2 ? -5 : -3, hi = n === 2 ? 9 : 5, A = mat(n, function () { return ri(rng, lo, hi); });
    var tr = trace(A), dt = det(A), why, meth;
    if (n === 2) {
      why = 'tr = ' + sg(A[0][0]) + ' + ' + (A[1][1] < 0 ? '(' + sg(A[1][1]) + ')' : A[1][1]) + ' = ' + sg(tr) + ', det = ' + sg(A[0][0] * A[1][1]) + ' − ' + sg(A[0][1] * A[1][0]).replace(/^−/, '(−') + (A[0][1] * A[1][0] < 0 ? ')' : '') + ' = ' + sg(dt);
      meth = [M('Trace', 'sum of the diagonal: ' + sg(tr)), M('2×2 determinant', 'ad − bc = ' + sg(A[0][0] * A[1][1]) + ' − (' + sg(A[0][1] * A[1][0]) + ') = ' + sg(dt))];
    } else {
      var sr = sarrus(A), zl = zeroLine(A), ex = zl ? expand(A, zl.kind, zl.k) : expand(A, 'r', 0);
      why = 'tr = ' + sg(tr) + ', det = ' + sg(sr.pos) + ' − (' + sg(sr.neg) + ') = ' + sg(dt) + ' (Sarrus)';
      var m1 = M('Expand along ' + (zl ? (zl.kind === 'r' ? 'row ' : 'column ') + (zl.k + 1) + ' (it has a zero)' : 'row 1'), ex.text + ' = ' + sg(ex.val));
      var m2 = M('Sarrus', 'diagonals: ' + sg(sr.pos) + ' − (' + sg(sr.neg) + ') = ' + sg(dt));
      meth = zl ? [m1, m2] : [m2, m1];
      meth.unshift(M('Trace', 'sum of the diagonal: ' + sg(tr)));
    }
    return { kind: 'ordered', count: 2, mats: [{ name: 'A', rows: A }], prompt: 'Type tr and det of $A$, in that order', answer: [tr, dt], reason: why, methods: meth };
  };

  GEN.tri3 = function (rng) {
    var shape = pick(rng, ['upper', 'lower', 'diag', 'block', 'block']), A, roots, why, d, meth;
    if (shape === 'block') {
      var e = eig2Matrix(rng, false), x = ri(rng, -4, 6), front = rng() < 0.5;
      A = mat(3, function (i, j) {
        if (front) return i < 2 && j < 2 ? e.A[i][j] : i === 2 && j === 2 ? x : 0;
        return i > 0 && j > 0 ? e.A[i - 1][j - 1] : i === 0 && j === 0 ? x : 0;
      });
      roots = sorted(e.roots.concat([x]));
      var btr = trace(e.A), bdt = det(e.A);
      why = 'block-diagonal: the 2×2 block (tr = ' + sg(btr) + ', det = ' + sg(bdt) + ') gives ' + rootsReason(e.roots[0], e.roots[1]) + ', the 1×1 block gives ' + sg(x);
      meth = [M('Block-diagonal', 'χ = χ_block × (X − ' + sg(x) + '): the 1×1 block gives ' + sg(x) + ', the 2×2 block (tr ' + sg(btr) + ', det ' + sg(bdt) + ') gives ' + rootsReason(e.roots[0], e.roots[1])),
        M('Expand along a row or column with zeros', 'the zero row/column splits off the factor (X − ' + sg(x) + ')'), M('Check', 'sum of the eigenvalues = ' + sg(roots[0] + roots[1] + roots[2]) + ' = tr A')];
    } else {
      d = [ri(rng, -4, 7), ri(rng, -4, 7), ri(rng, -4, 7)];
      A = upper(rng, d);
      if (shape === 'diag') A = mat(3, function (i, j) { return i === j ? d[i] : 0; });
      if (shape === 'lower') A = lowerOf(A);
      roots = sorted(d);
      why = (shape === 'diag' ? 'diagonal' : 'triangular') + ': the eigenvalues are the diagonal entries ' + listText(d);
      meth = [M(shape === 'diag' ? 'Diagonal matrix' : 'Triangular matrix', 'the eigenvalues are the diagonal entries: ' + listText(d)),
        M('Characteristic polynomial', 'det(XI − A) is triangular too: (X − ' + sg(d[0]) + ')(X − ' + sg(d[1]) + ')(X − ' + sg(d[2]) + ')'), M('Check', 'sum = ' + sg(d[0] + d[1] + d[2]) + ' = tr A')];
    }
    return { kind: 'nums', count: 3, mats: [{ name: 'A', rows: A }], prompt: 'Eigenvalues of $A$ (three, repeats allowed)', answer: roots, reason: why, methods: meth,
      check: function () { return same(sorted(intRoots(A).roots), roots); } };
  };

  GEN.rowsum = function (rng) {
    for (;;) {
      var n = rng() < 0.45 ? 2 : 3, s = ri(rng, -3, 9), A = [], ok = true, i, j;
      for (i = 0; i < n; i++) {
        var row = [], sum = 0;
        for (j = 0; j < n - 1; j++) { var x = ri(rng, -5, 9); row.push(x); sum += x; }
        var last = s - sum;
        if (last < -5 || last > 9) { ok = false; break; }
        row.push(last); A.push(row);
      }
      if (!ok) continue;
      var tr = trace(A);
      return { kind: 'num', count: 1, mats: [{ name: 'A', rows: A }], prompt: 'Every row sums to the same $s$. Give $s$, an eigenvalue', answer: [s],
        reason: 'A(1, …, 1) = ' + sg(s) + '·(1, …, 1): ' + sg(s) + ' is an eigenvalue, eigenvector (1, …, 1)',
        methods: [M('Row-sum trick', 'every row sums to ' + sg(s) + ', so A·(1, …, 1) = ' + sg(s) + '·(1, …, 1)'),
          M('Trace check', 'the other eigenvalue' + (n === 3 ? 's add' : ' is') + ' ' + sg(tr - s) + ' (since the sum is tr A = ' + sg(tr) + ')')],
        check: function () { return eigenOf(A, new Array(n).fill(1)) === s; } };
    }
  };

  GEN.sym2 = function (rng) {
    var a = ri(rng, -3, 7), b = pick(rng, [-4, -3, -2, -1, 1, 2, 3, 4, 5]), A = [[a, b], [b, a]], r = sorted([a + b, a - b]);
    return { kind: 'nums', count: 2, mats: [{ name: 'A', rows: A }], prompt: 'Eigenvalues of $A$', answer: r,
      reason: '(1, 1) → ' + sg(a + b) + ' = a + b, (1, −1) → ' + sg(a - b) + ' = a − b',
      methods: [M('Eigenvectors (1, 1) and (1, −1)', 'A(1, 1) = ' + sg(a + b) + '·(1, 1) and A(1, −1) = ' + sg(a - b) + '·(1, −1)'),
        M('Sum and product', 'sum ' + sg(2 * a) + ', product ' + sg(a * a - b * b) + ': ' + rootsReason(r[0], r[1]))],
      check: function () { return same(sorted(intRoots(A).roots), r); } };
  };

  // ---- §6 ----
  GEN.evec = function (rng) {
    for (var t = 0; t < 300; t++) {
      var c = pick(rng, ['two', 'two', 'rowsum', 'block']), A, v, l;
      if (c === 'two') {
        var e = eig2Matrix(rng, false), a = e.A[0][0], b = e.A[0][1];
        l = pick(rng, e.roots); v = [b, l - a];
        var g = gcd(v[0], v[1]) || 1; v = v.map(function (x) { return x / g; });
        if (rng() < 0.5) v = v.map(function (x) { return -x; });
        A = e.A;
      } else if (c === 'rowsum') {
        var r = GEN.rowsum(rng); A = r.mats[0].rows; v = new Array(A.length).fill(1);
      } else {
        var e2 = eig2Matrix(rng, false), x = ri(rng, -4, 6); A = mat(3, function (i2, j) { return i2 < 2 && j < 2 ? e2.A[i2][j] : i2 === 2 && j === 2 ? x : 0; });
        v = rng() < 0.5 ? [0, 0, ri(rng, 1, 3)] : (function () { var l2 = e2.roots[0], vv = [e2.A[0][1], l2 - e2.A[0][0]], g2 = gcd(vv[0], vv[1]) || 1; return [vv[0] / g2, vv[1] / g2, 0]; })();
      }
      var near = rng() < 0.35;
      if (near) { var k = ri(rng, 0, v.length - 1); v = v.slice(); v[k] += pick(rng, [-2, -1, 1, 2]); }
      if (v.every(function (x) { return x === 0; }) || v.some(function (x) { return Math.abs(x) > 9; })) continue;
      l = eigenOf(A, v);
      var w = matVec(A, v), allOnes = v.every(function (x) { return x === 1; });
      var why = 'Av = ' + vecText(w) + (l === null ? ' is not a multiple of v = ' + vecText(v) + ': not an eigenvector' : ' = ' + sg(l) + '·' + vecText(v) + ' → λ = ' + sg(l));
      var meth = [M('Compute Av', 'Av = ' + vecText(w) + (l === null ? ': not a multiple of v' : ' = ' + sg(l) + '·v')), M('Ratio test', 'the ratios (Av)ᵢ / vᵢ must all be equal' + (l === null ? ': they are not' : ': all ' + sg(l)))];
      if (allOnes) meth.unshift(M('Row sums', 'for v = (1, …, 1), Av is the vector of row sums ' + vecText(w) + (l === null ? ': not constant' : ': all ' + sg(l))));
      return { kind: 'lam', count: 1, mats: [{ name: 'A', rows: A }, { name: 'v', rows: v.map(function (x) { return [x]; }) }], prompt: 'Is $v$ an eigenvector? Type $\\lambda$, or n if not', answer: l === null ? 'n' : [l], reason: why, methods: meth };
    }
    throw new Error('evec drill: no draw');
  };

  GEN.eigsp = function (rng) {
    for (var t = 0; t < 300; t++) {
      var kind = pick(rng, ['vec', 'vec', 'dim']), A;
      if (kind === 'dim') A = builderFor(rng, ['jordan2', 'repeat3', 'jordan3', 'distinct3', 'distinct2']).A;
      else A = pick(rng, [0, 1, 2]) === 0 ? eig2Matrix(rng, false).A : builderFor(rng, ['repeat3', 'jordan3', 'distinct3']).A;
      var an = analyse(A);
      if (!an.ok) continue;
      var l = pick(rng, an.distinct), B = shift(A, l), n = A.length, basis = nullBasis(B), geo = n - rank(B);
      if (kind === 'dim') {
        return { kind: 'num', count: 1, mats: [{ name: 'A', rows: A }], prompt: 'dim $E_{' + l + '}$ (the eigenspace for $\\lambda = ' + l + '$)', answer: [geo],
          reason: 'rk(' + AmL(l) + ') = ' + (n - geo) + ' → dim E = ' + n + ' − ' + (n - geo) + ' = ' + geo + ' (multiplicity ' + an.info[l].alg + ')',
          methods: [M('Rank–nullity', 'dim E_' + sg(l) + ' = n − rk(' + AmL(l) + ') = ' + n + ' − ' + (n - geo) + ' = ' + geo), M('Compare with the multiplicity', 'λ = ' + sg(l) + ' has multiplicity ' + an.info[l].alg + ' in χ, and 1 ≤ dim E ≤ multiplicity')],
          check: function () { return rank(B) === n - geo; } };
      }
      var v = basis[0], test = function (x) { return x.some(function (c) { return !rzero(c); }) && matVecR(B, x).every(rzero); };
      var meth = [];
      if (n === 2) {
        var row = B[0].some(function (x) { return x !== 0; }) ? B[0] : B[1];
        meth.push(M('Perpendicular to a row', '' + AmL(l) + ' = ' + rowsText(B) + ': a row (' + row.map(sg).join(' ') + ') gives v = (' + sg(-row[1]) + ', ' + sg(row[0]) + ') up to a multiple'));
      }
      meth.push(M('Solve (A − λI)X = 0', '' + AmL(l) + ' = ' + rowsText(B) + '; free variable(s) set to 1: basis ' + basis.map(vecText).join(', ')));
      meth.push(M('Check', 'A·' + vecText(v) + ' = ' + sg(l) + '·' + vecText(v)));
      return { kind: 'vec', count: n, mats: [{ name: 'A', rows: A }], prompt: 'Type a non-zero vector of $E_{' + l + '}$ (eigenvalue $' + l + '$)', answer: v, test: test,
        reason: 'Ker(' + AmL(l) + '): basis ' + basis.map(vecText).join(', '), methods: meth, check: function () { return test(ratVec(v)) && eigenOf(A, v) === l; } };
    }
    throw new Error('eigsp: no draw');
  };

  // ---- §7 ----
  GEN.diag = function (rng) {
    for (var t = 0; t < 200; t++) {
      var c = pick(rng, ['distinct2', 'distinct3', 'repeatdiag', 'scalar', 'jordan2', 'jordan3', 'rot', 'sym', 'tri']), A, yes, why, an, meth;
      if (c === 'distinct2') { var e = eig2Matrix(rng, false); A = e.A; }
      else if (c === 'distinct3') { var d = shuffle(rng, [-3, -2, -1, 0, 1, 2, 3, 4, 5]).slice(0, 3); A = upper(rng, d); }
      else if (c === 'repeatdiag') { var v = ri(rng, -3, 5), w = ri(rng, -3, 5); A = mat(3, function (i, j) { return i === j ? (i < 2 ? v : w) : 0; }); }
      else if (c === 'scalar') { var s = ri(rng, -3, 6); A = mat(2, function (i, j) { return i === j ? s : 0; }); }
      else if (c === 'jordan2') { var a = ri(rng, -3, 6), b = pick(rng, [1, 1, 2, 3, -1]); A = rng() < 0.5 ? [[a, b], [0, a]] : [[a, 0], [b, a]]; if (rng() < 0.35) { var ee = eig2Matrix(rng, true); if (ee.roots[0] === ee.roots[1]) A = ee.A; } }
      else if (c === 'jordan3') { var a3 = ri(rng, -3, 6), b3 = ri(rng, -3, 6), one = pick(rng, [1, 1, 2]); A = rng() < 0.5 ? [[a3, one, 0], [0, a3, 0], [0, 0, b3]] : [[b3, 0, 0], [0, a3, one], [0, 0, a3]]; }
      else if (c === 'rot') { var p = ri(rng, -3, 3), q = pick(rng, [1, 1, 2, 3, -1, -2]); A = rng() < 0.5 ? [[p, -q], [q, p]] : [[0, -1], [1, 0]]; }
      else if (c === 'sym') { A = [[ri(rng, -3, 6), 0], [0, 0]]; var bb = pick(rng, [-3, -2, -1, 1, 2, 3]); A[1][1] = ri(rng, -3, 6); A[0][1] = bb; A[1][0] = bb; }
      else { var dd = [ri(rng, -2, 4), ri(rng, -2, 4), 0]; dd[2] = dd[0]; A = upper(rng, dd); }   // triangular with a repeated diagonal entry
      if (A.length === 2 && !(c === 'distinct2' || c === 'scalar' || c === 'jordan2' || c === 'rot' || c === 'sym')) continue;
      if (A.length === 2) {
        yes = diag2(A);
        var dsc = Math.pow(trace(A), 2) - 4 * det(A), lam2 = trace(A) / 2;
        if (dsc < 0) {
          why = 'tr² − 4 det = ' + sg(dsc) + ' < 0: no real eigenvalues, not diagonalisable over R (over C it is)';
          meth = [M('Real roots?', 'χ = ' + quad(trace(A), det(A)) + ' has discriminant ' + sg(dsc) + ' < 0: non-real roots, so not diagonalisable over R'), M('Over C', 'two distinct eigenvalues (complex conjugates): diagonalisable over C')];
        } else if (dsc > 0) {
          why = (c === 'sym' ? 'real symmetric → ' : '') + 'two distinct eigenvalues → diagonalisable';
          meth = [M('Shortcut: n distinct eigenvalues', 'discriminant ' + dsc + ' > 0: two distinct real eigenvalues in dimension 2' + (c === 'sym' ? ' (and A is symmetric)' : '')), M('Test A', 'P_A = (X − r)(X − s) with r ≠ s: distinct factors')];
        } else if (yes) {
          why = 'A = ' + sg(A[0][0]) + '·I is already diagonal';
          meth = [M('Scalar matrix', 'A = ' + sg(A[0][0]) + 'I: already diagonal, deg P_A = 1'), M('Test A', 'P_A = ' + fac(A[0][0]) + ': a single distinct factor')];
        } else {
          why = 'only eigenvalue ' + sg(lam2) + ', rank(' + AmL(lam2) + ') = 1 → dim E = 1 < 2: not diagonalisable (A ≠ ' + sg(lam2) + 'I)';
          meth = [M('Shortcut: non-scalar with one eigenvalue', 'A ≠ ' + sg(lam2) + 'I, so deg P_A ≥ 2 and P_A = ' + fac(lam2) + '² has a repeated factor: not diagonalisable'),
            M('Test B', 'rk(' + AmL(lam2) + ') = 1, dim E = 1 < 2')];
        }
      } else {
        an = analyse(A);
        if (!an.ok) continue;
        yes = an.diag;
        var dims = an.distinct.map(function (l) { return 'λ = ' + sg(l) + ': ' + an.info[l].geo; }).join(', ');
        if (yes && an.distinct.length === 3) { why = '3 distinct eigenvalues → diagonalisable'; meth = [M('Shortcut: n distinct eigenvalues', '3 distinct eigenvalues ' + listText(an.distinct) + ' in dimension 3'), M('Test A', 'P_A has three distinct factors')]; }
        else if (yes) {
          why = 'dim E_λ add up to 3 (' + dims + ') → diagonalisable';
          meth = [M('A is diagonal', 'a diagonal matrix: P_A = ' + polyText(an.distinct.reduce(function (o, l) { o[l] = 1; return o; }, {}), false) + ' (distinct factors)'), M('Test B', 'dim E_λ: ' + dims + ', total 3')];
        } else {
          var bad = an.distinct.filter(function (l) { return an.info[l].geo < an.info[l].alg; })[0];
          why = 'λ = ' + sg(bad) + ' has multiplicity ' + an.info[bad].alg + ' but dim E = 3 − rank(' + AmL(bad) + ') = ' + an.info[bad].geo + ' → not diagonalisable';
          meth = [M('Test B', 'λ = ' + sg(bad) + ': multiplicity ' + an.info[bad].alg + ', dim E = 3 − rk(' + AmL(bad) + ') = ' + an.info[bad].geo + ' < ' + an.info[bad].alg + ' → no'),
            M('Test A', 'P_A has ' + fac(bad) + '^' + an.minExps[bad] + ': a repeated factor → no')];
        }
      }
      return { kind: 'yn', count: 1, mats: [{ name: 'A', rows: A }], prompt: 'Diagonalisable over $\\mathbb{R}$?', answer: yes ? 'y' : 'n', reason: why, methods: meth };
    }
    throw new Error('diag drill: no draw');
  };

  // ---- §8 ----
  GEN.diagpd = function (rng) {
    for (var t = 0; t < 400; t++) {
      var A, roots;
      if (rng() < 0.3) { var d3 = shuffle(rng, [-2, -1, 0, 1, 2, 3, 4]).slice(0, 3); A = upper(rng, d3); roots = d3; }
      else { var e = eig2Matrix(rng, false); A = e.A; roots = e.roots; }
      var order = shuffle(rng, roots), n = A.length, cols = order.map(function (l) { var v = nullBasis(shift(A, l))[0]; return rng() < 0.4 ? v.map(function (x) { return -x + 0; }) : v; });
      if (cols.some(function (c) { return c.some(function (x) { return Math.abs(x) > 9; }); })) continue;
      var P = mat(n, function (i, j) { return cols[j][i]; });
      for (var j = 0; j < n; j++) if (!same(matVec(A, cols[j]), cols[j].map(function (x) { return x * order[j]; }))) throw new Error('diagpd self-check');
      var lines = cols.map(function (c, k) { return 'A·' + vecText(c) + ' = ' + sg(order[k]) + '·' + vecText(c); }).join('; ');
      if (rng() < 0.6) {
        return { kind: 'ordered', count: n, mats: [{ name: 'A', rows: A }, { name: 'P', rows: P }], prompt: 'The columns of $P$ are eigenvectors of $A$. Type the diagonal of $D$ ($P^{-1}AP = D$)', answer: order,
          reason: 'A·(column j) = λⱼ·(column j): ' + order.map(sg).join(', '),
          methods: [M('Eigenvalue of each column', lines), M('Same order as the columns', 'D = diag(' + order.map(sg).join(', ') + '): the j-th eigenvalue goes with the j-th column of P')] };
      }
      var wrong = rng() < 0.5, claim = order.slice();
      if (wrong) { if (n === 2 || rng() < 0.5) { var tmp = claim[0]; claim[0] = claim[1]; claim[1] = tmp; } else claim[2] = claim[2] + pick(rng, [-1, 1]); }
      var ok = same(claim, order), D = mat(n, function (i, j2) { return i === j2 ? claim[i] : 0; });
      if (!ok && same(claim, order)) continue;
      return { kind: 'yn', count: 1, mats: [{ name: 'A', rows: A }, { name: 'P', rows: P }, { name: 'D', rows: D }], prompt: 'Is $P^{-1}AP = D$?', answer: ok ? 'y' : 'n',
        reason: ok ? 'AP = PD: ' + order.map(sg).join(', ') + ' match the columns' : 'D should be diag(' + order.map(sg).join(', ') + '): the eigenvalues in the order of the columns',
        methods: [M('AP = PD column by column', lines + '; D claims ' + claim.map(sg).join(', ') + (ok ? ': match' : ': mismatch')), M('Order matters', 'swapping the eigenvalues in D without swapping the columns of P is wrong')] };
    }
    throw new Error('diagpd: no draw');
  };

  // ---- §9 ----
  GEN.pow = function (rng) {
    var c = pick(rng, ['diag', 'unip', 'rank1']), A, n, i, j, why, meth;
    if (c === 'diag') {
      var a = ri(rng, -3, 4), b = ri(rng, -3, 4); A = [[a, 0], [0, b]]; n = ri(rng, 2, 5);
      i = ri(rng, 0, 1); j = i; why = 'diagonal: Aⁿ = diag(aⁿ, bⁿ) → ' + sg(Math.pow(A[i][i], n));
      meth = [M('Diagonal matrix', 'power each diagonal entry: ' + sg(A[i][i]) + '^' + n + ' = ' + sg(Math.pow(A[i][i], n)))];
    } else if (c === 'unip') {
      var k = pick(rng, [1, 1, 2, 3, -1]); A = [[1, k], [0, 1]]; n = ri(rng, 2, 9); i = 0; j = 1;
      why = '[[1, k], [0, 1]]^n = [[1, nk], [0, 1]] → ' + n + '·' + sg(k) + ' = ' + sg(n * k);
      meth = [M('Guess from A², A³', 'A² = [[1, ' + sg(2 * k) + '], [0, 1]], A³ = [[1, ' + sg(3 * k) + '], [0, 1]] → Aⁿ = [[1, ' + sg('n·' + k) + '], [0, 1]] (prove by induction): ' + sg(n * k)),
        M('A = I + N', 'N = A − I has N² = 0, so Aⁿ = I + nN: the (1, 2) entry is ' + n + '·' + sg(k))];
    } else {
      var u = [ri(rng, -2, 3), ri(rng, -2, 3)], w = [ri(rng, -2, 3), ri(rng, -2, 3)];
      A = mat(2, function (p, q) { return u[p] * w[q]; });
      if (trace(A) <= 0 || trace(A) > 4 || rank(A) !== 1) return GEN.pow(rng);
      n = ri(rng, 3, 5); i = ri(rng, 0, 1); j = ri(rng, 0, 1);
      var cc = trace(A);
      why = 'rank 1, A² = ' + cc + 'A (c = tr A) → Aⁿ = ' + cc + '^' + (n - 1) + '·A → ' + sg(Math.pow(cc, n - 1)) + '·' + sg(A[i][j]);
      meth = [M('A² = cA', 'rank 1 so A² = (tr A)·A = ' + cc + 'A; by induction Aⁿ = ' + cc + '^' + (n - 1) + '·A = ' + sg(Math.pow(cc, n - 1)) + '·A'),
        M('Eigenvalues 0 and ' + cc, 'Aⁿ = aₙA + bₙI with roots 0 and ' + cc + ': bₙ = 0, aₙ = ' + cc + '^' + (n - 1))];
    }
    var val = mpow(A, n)[i][j];
    meth.push(M('Check', 'n = 1 gives A itself'));
    return { kind: 'num', count: 1, mats: [{ name: 'A', rows: A }], prompt: 'Entry (' + (i + 1) + ', ' + (j + 1) + ') of $A^{' + n + '}$', answer: [val], reason: why, methods: meth };
  };

  GEN.pown = function (rng) {
    for (;;) {
      var e = eig2Matrix(rng, false, -3, 4), A = e.A, r = e.roots[0], s = e.roots[1], n = pick(rng, [2, 3, 3, 4]);
      var an = (Math.pow(r, n) - Math.pow(s, n)) / (r - s), bn = Math.pow(r, n) - an * r, tr = trace(A), dt = det(A);
      var lhs = mpow(A, n), rhs = mat(2, function (i, j) { return an * A[i][j] + (i === j ? bn : 0); });
      if (JSON.stringify(lhs) !== JSON.stringify(rhs)) throw new Error('pown self-check');
      var solve = M('Solve rⁿ = aₙr + bₙ, sⁿ = aₙs + bₙ', 'roots ' + sg(r) + ', ' + sg(s) + ': ' + sg(Math.pow(r, n)) + ' = ' + sg(r) + 'aₙ + bₙ, ' + sg(Math.pow(s, n)) + ' = ' + sg(s) + 'aₙ + bₙ → aₙ = ' + sg(an) + ', bₙ = ' + sg(bn));
      var chm = M('Cayley–Hamilton recurrence', 'A² = tr·A − det·I = ' + sg(tr) + 'A − (' + sg(dt) + ')I; each step: a′ = tr·a + b, b′ = −det·a → ' + (n === 2 ? 'a₂ = ' + sg(tr) + ', b₂ = ' + sg(-dt) : 'after ' + (n - 1) + ' step' + (n > 2 ? 's' : '') + ': aₙ = ' + sg(an) + ', bₙ = ' + sg(bn)));
      var meth = n === 2 ? [chm, solve] : [solve, chm];
      meth.push(M('Direct', 'compute Aⁿ = ' + rowsText(lhs) + ' and read off aₙ, bₙ'));
      return { kind: 'ordered', count: 2, mats: [{ name: 'A', rows: A }], prompt: 'For $n = ' + n + '$: $A^n = a_n A + b_n I$. Type $a_n$ and $b_n$', answer: [an, bn], reason: 'r = ' + sg(r) + ', s = ' + sg(s) + ' → aₙ = (rⁿ − sⁿ)/(r − s) = ' + sg(an) + ', bₙ = rⁿ − aₙr = ' + sg(bn), methods: meth };
    }
  };

  // ---- §10 ----
  GEN.inv = function (rng) {
    if (rng() < 0.5) {   // inverse entry, det = ±1
      for (var t = 0; t < 400; t++) {
        var a = ri(rng, -3, 5), b = ri(rng, -3, 5), c = ri(rng, -3, 5), dl = pick(rng, [1, -1]);
        if (a === 0) continue;
        var d = (dl + b * c) / a;
        if (d !== Math.floor(d) || Math.abs(d) > 6) continue;
        var A = [[a, b], [c, d]];
        if (det(A) !== dl) continue;
        var inv = [[d * dl, -b * dl], [-c * dl, a * dl]], i = ri(rng, 0, 1), j = ri(rng, 0, 1);
        if (mul(A, inv)[0][0] !== 1 || mul(A, inv)[0][1] !== 0) continue;
        return { kind: 'num', count: 1, mats: [{ name: 'A', rows: A }], prompt: 'Entry (' + (i + 1) + ', ' + (j + 1) + ') of $A^{-1}$', answer: [inv[i][j]],
          reason: 'det = ' + sg(dl) + ' → A⁻¹ = ' + (dl === 1 ? '' : '−') + '[[d, −b], [−c, a]] = ' + rowsText(inv),
          methods: [M('Adjugate', 'det = ' + sg(dl) + ': A⁻¹ = ' + (dl === 1 ? '' : '−') + '[[d, −b], [−c, a]] = ' + rowsText(inv)), M('Cayley–Hamilton', 'A² − ' + sg(trace(A)) + 'A + ' + sg(dl) + 'I = 0 → A⁻¹ = ' + sg(dl) + '(' + sg(trace(A)) + 'I − A)')] };
      }
    }
    var B = mat(2, function () { return ri(rng, -3, 5); }), tr = trace(B), dt = det(B), sq = mul(B, B), p = ri(rng, 0, 1), q = ri(rng, 0, 1);
    return { kind: 'num', count: 1, mats: [{ name: 'A', rows: B }], prompt: 'Entry (' + (p + 1) + ', ' + (q + 1) + ') of $A^{2}$', answer: [sq[p][q]],
      reason: 'A² = tr·A − det·I = ' + sg(tr) + 'A − (' + sg(dt) + ')I = ' + rowsText(sq),
      methods: [M('Cayley–Hamilton', 'A² = tr·A − det·I = ' + sg(tr) + 'A − (' + sg(dt) + ')I: entry (' + (p + 1) + ', ' + (q + 1) + ') = ' + sg(sq[p][q])), M('Direct product', 'row ' + (p + 1) + ' of A × column ' + (q + 1) + ' of A')] };
  };

  GEN.invpoly = function (rng) {
    for (var t = 0; t < 400; t++) {
      var A = mat(2, function () { return ri(rng, -3, 5); }), dt = det(A), tr = trace(A);
      if (rng() < 0.35) {   // invertible or not, from P_A(0)
        var e = eig2Matrix(rng, true, -2, 5), roots = e.roots, B = e.A, inv = det(B) !== 0, ex = {};
        roots.forEach(function (l) { ex[l] = (ex[l] || 0) + 1; });
        return { kind: 'yn', count: 1, mats: [{ name: 'A', rows: B }], prompt: 'χ = ' + polyText(ex, false) + '. Is $A$ invertible?', answer: inv ? 'y' : 'n',
          reason: inv ? 'χ(0) = det A = ' + sg(det(B)) + ' ≠ 0: invertible' : 'χ(0) = 0: 0 is an eigenvalue, so A is not invertible',
          methods: [M('Read χ(0)', 'χ(0) = ' + (roots[0] * roots[1] === 0 ? '0 (a root is 0)' : sg(roots[0] * roots[1]) + ' ≠ 0') + ': ' + (inv ? 'invertible' : 'not invertible')),
            M('Eigenvalues', 'A is invertible ⇔ 0 is not an eigenvalue: eigenvalues ' + rootsReason(roots[0], roots[1]))],
          check: function () { return (det(B) !== 0) === inv; } };
      }
      if (dt === 0) continue;
      var i = ri(rng, 0, 1), j = ri(rng, 0, 1), adj = [[A[1][1], -A[0][1]], [-A[1][0], A[0][0]]], ans = rat(adj[i][j], dt);
      var p = -tr, q = dt, rel = 'A² ' + (p < 0 ? '− ' : '+ ') + (Math.abs(p) === 1 ? '' : Math.abs(p)) + 'A ' + (q < 0 ? '− ' : '+ ') + Math.abs(q) + 'I = 0';
      if (p === 0) rel = 'A² ' + (q < 0 ? '− ' : '+ ') + Math.abs(q) + 'I = 0';
      var invM = mat(2, function (a2, b2) { return rat(adj[a2][b2], dt); });
      if (!matVecR(A, [invM[0][0], invM[1][0]]).every(function (x, k) { return req(x, rat(k === 0 ? 1 : 0)); })) throw new Error('invpoly self-check');
      return { kind: 'rats', count: 1, mats: [{ name: 'A', rows: A }], prompt: 'Using ' + rel + ', entry (' + (i + 1) + ', ' + (j + 1) + ') of $A^{-1}$ (a fraction a/b is fine)', answer: [ans],
        reason: 'A(A ' + (p < 0 ? '− ' : '+ ') + Math.abs(p) + 'I) = ' + sg(-q) + 'I → A⁻¹ = ' + (q < 0 ? '−' : '') + '(1/' + Math.abs(q) + ')(A ' + (p < 0 ? '− ' : '+ ') + Math.abs(p) + 'I) → ' + rText(ans),
        methods: [M('From the relation', 'A(A ' + (p < 0 ? '− ' : '+ ') + Math.abs(p) + 'I) = ' + sg(-q) + 'I, so A⁻¹ = ' + sg(rText(rat(-1, q))) + '·(A ' + (p < 0 ? '− ' : '+ ') + Math.abs(p) + 'I): entry (' + (i + 1) + ', ' + (j + 1) + ') = ' + rText(ans)),
          M('Adjugate', 'A⁻¹ = (1/' + sg(dt) + ')·[[d, −b], [−c, a]]: entry (' + (i + 1) + ', ' + (j + 1) + ') = ' + rText(ans)), M('Check', 'A·A⁻¹ = I')] };
    }
    throw new Error('invpoly: no draw');
  };

  // ---- §11 ----
  GEN.bezout = function (rng) {
    function pmul(a, b) { var out = new Array(a.length + b.length - 1).fill(0).map(function () { return rat(0); }); a.forEach(function (x, i) { b.forEach(function (y, j) { out[i + j] = radd(out[i + j], rmul(x, y)); }); }); return out; }   // low degree first
    function pev(p, x) { return p.reduce(function (s, c, k) { var t = rat(1); for (var m = 0; m < k; m++) t = rmul(t, x); return radd(s, rmul(c, t)); }, rat(0)); }
    var a = ri(rng, -3, 4), b, two = rng() < 0.4;
    do { b = ri(rng, -3, 4); } while (Math.abs(a - b) < 1 || Math.abs(a - b) > (two ? 2 : 3));
    if (!two) {
      var U = rat(1, b - a), V = rat(1, a - b);
      for (var x = 0; x < 5; x++) { var val = radd(rmul(U, rat(x - a)), rmul(V, rat(x - b))); if (!req(val, rat(1))) throw new Error('bezout self-check'); }
      return { kind: 'rats', count: 2, mats: [], prompt: 'Find constants U, V with U' + fac(a) + ' + V' + fac(b) + ' = 1. Type U then V (fractions a/b are fine)', answer: [U, V],
        reason: 'X = ' + b + ': U(' + sg(b - a) + ') = 1 → U = ' + rText(U) + '; X = ' + a + ': V(' + sg(a - b) + ') = 1 → V = ' + rText(V),
        methods: [M('Evaluate at a root', 'at X = ' + b + ': U·(' + sg(b - a) + ') = 1, U = ' + rText(U) + '; at X = ' + a + ': V·(' + sg(a - b) + ') = 1, V = ' + rText(V)),
          M('Match coefficients', 'X: U + V = 0; constant: −' + sg(a) + 'U − ' + sg(b) + 'V = 1'), M('Check by expanding', 'U + V = 0 and the constant term is 1')] };
    }
    // U(X − a)² + V(X − b) = 1: U = 1/(b − a)², V = (1 − U(X − a)²)/(X − b)
    var Uc = rat(1, (b - a) * (b - a)), top = [radd(rat(1), rmul(rat(-1), rmul(Uc, rat(a * a)))), rmul(Uc, rat(2 * a)), rmul(rat(-1), Uc)];   // low first: 1 − U(X² − 2aX + a²)
    var q1 = top[2], q0 = radd(top[1], rmul(rat(b), q1));   // (X − b)(q1 X + q0) = q1 X² + (q0 − b q1) X − b q0
    var V1 = q1, V0 = q0;
    for (var y = 0; y < 5; y++) { var s = radd(rmul(Uc, rat((y - a) * (y - a))), rmul(radd(rmul(V1, rat(y)), V0), rat(y - b))); if (!req(s, rat(1))) throw new Error('bezout2 self-check'); }
    void pmul; void pev;
    return { kind: 'rats', count: 3, mats: [], prompt: 'Find a constant U and V = V₁X + V₀ with U' + fac(a) + '² + V' + fac(b) + ' = 1. Type U, V₁, V₀ (fractions a/b are fine)', answer: [Uc, V1, V0],
      reason: 'X = ' + b + ': U(' + sg(b - a) + ')² = 1 → U = ' + rText(Uc) + '; then V = (1 − U' + fac(a) + '²)/' + fac(b) + ' = ' + rText(V1) + 'X ' + (V0[0] < 0 ? '− ' + rText(rat(-V0[0], V0[1])) : '+ ' + rText(V0)),
      methods: [M('Evaluate at X = ' + b, 'U(' + sg(b - a) + ')² = 1, so U = ' + rText(Uc) + '; then divide 1 − U' + fac(a) + '² by ' + fac(b) + ': V₁ = ' + rText(V1) + ', V₀ = ' + rText(V0)),
        M('Match coefficients', 'X²: U + V₁ = 0; X and constant give V₀ and the last equation'), M('Check by expanding', 'at X = ' + a + ' the equation reads V(' + sg(a - b) + ') = 1')] };
  };

  GEN.kernlem = function (rng) {
    for (var t = 0; t < 200; t++) {
      var e = eig2Matrix(rng, false, -3, 4), A = e.A, r = e.roots[0], s = e.roots[1], x = [ri(rng, -3, 3), ri(rng, -3, 3)];
      if (x[0] === 0 && x[1] === 0) continue;
      var which = rng() < 0.5 ? 0 : 1, lam = e.roots[which], other = e.roots[1 - which];
      // x_lam = (A − other·I) x / (lam − other)
      var num = matVec(shift(A, other), x), u = num.map(function (c) { return rat(c, lam - other); });
      var w = x.map(function (c, k) { return rsub(rat(c), u[k]); });
      if (!matVecR(shift(A, lam), u).every(rzero) || !matVecR(shift(A, other), w).every(rzero)) throw new Error('kernlem self-check');
      var coef = rText(rat(1, lam - other));
      return { kind: 'rats', count: 2, mats: [{ name: 'A', rows: A }, { name: 'x', rows: x.map(function (c) { return [c]; }) }],
        prompt: 'P_A = ' + fac(r) + fac(s) + '. Write x = u + w with u ∈ E_' + lam + ' and w ∈ E_' + other + '. Type u (fractions a/b are fine)', answer: u,
        reason: 'u = (' + AmL(other) + ')x / (' + sg(lam) + ' − ' + sg(other) + ') = ' + vecText(u) + ', then w = x − u = ' + vecText(w),
        methods: [M('Bézout (the kernel lemma)', 'x = ' + coef + '(' + AmL(other) + ')x − ' + coef + '(' + AmL(lam) + ')x; the first piece lies in E_' + sg(lam) + ': u = ' + coef + '·' + vecText(num) + ' = ' + vecText(u)),
          M('Eigenvector basis', 'write x = α·v₁ + β·v₂ with eigenvectors of ' + sg(lam) + ' and ' + sg(other) + ', and keep α·v₁'), M('Check', '(' + AmL(lam) + ')u = 0')] };
    }
    throw new Error('kernlem: no draw');
  };

  GEN.symsplit = function (rng) {
    var Mx = mat(2, function () { return ri(rng, -3, 5); }), Mt = transpose(Mx), sym = rng() < 0.5, i = ri(rng, 0, 1), j = ri(rng, 0, 1);
    var S = mat(2, function (a, b) { return rat(Mx[a][b] + Mt[a][b], 2); }), T = mat(2, function (a, b) { return rat(Mx[a][b] - Mt[a][b], 2); });
    if (!req(radd(S[i][j], T[i][j]), rat(Mx[i][j]))) throw new Error('symsplit self-check');
    var ans = sym ? S[i][j] : T[i][j];
    return { kind: 'rats', count: 1, mats: [{ name: 'M', rows: Mx }], prompt: 'M = S + T with S symmetric and T antisymmetric. Entry (' + (i + 1) + ', ' + (j + 1) + ') of $' + (sym ? 'S' : 'T') + '$ (a/b is fine)', answer: [ans],
      reason: (sym ? 'S = ½(M + Mᵀ)' : 'T = ½(M − Mᵀ)') + ': (' + sg(Mx[i][j]) + (sym ? ' + ' : ' − ') + (Mt[i][j] < 0 ? '(' + sg(Mt[i][j]) + ')' : Mt[i][j]) + ')/2 = ' + rText(ans),
      methods: [M('Kernel lemma with τ² = Id', 'Bézout for X − 1 and X + 1: M = ½(M + Mᵀ) + ½(M − Mᵀ); ' + (sym ? 'S' : 'T') + ' entry (' + (i + 1) + ', ' + (j + 1) + ') = ' + rText(ans)),
        M('Check', 'S is symmetric, T is antisymmetric, S + T = M')] };
  };

  // ---------- sections 12–14 of the updated sheet: χ_A, Cayley–Hamilton, multiplicities ----------

  // Faddeev–LeVerrier, exact on integers, any size; highest degree first.
  function charPolyN(A) {
    var n = A.length, Mk = eye(n), c = [1], k, AM;
    for (k = 1; k <= n; k++) { AM = mul(A, Mk); c.push(-trace(AM) / k); Mk = AM.map(function (r, i) { return r.map(function (x, j) { return x + (i === j ? c[k] : 0); }); }); }
    return c.map(function (x) { return x + 0; });
  }
  function isTri(A) { var up = true, lo = true; A.forEach(function (r, i) { r.forEach(function (x, j) { if (j > i && x !== 0) lo = false; if (j < i && x !== 0) up = false; }); }); return up || lo; }
  // P and P⁻¹ (integers) from a few elementary row operations; then A = P J P⁻¹ has the structure of J but is not triangular.
  function conj(rng, J) {
    var n = J.length;
    for (var t = 0; t < 300; t++) {
      var P = eye(n), Q = eye(n), ops = ri(rng, 2, 4), k;
      for (k = 0; k < ops; k++) {
        var i = ri(rng, 0, n - 1), j = ri(rng, 0, n - 1), c = pick(rng, [-2, -1, 1, 2]);
        if (i === j) continue;
        var E = eye(n), Ei = eye(n); E[i][j] = c; Ei[i][j] = -c;
        P = mul(E, P); Q = mul(Q, Ei);
      }
      var A = mul(mul(P, J), Q);
      if (inR(A, -9, 9) && !isTri(A)) return A;
    }
    return J;
  }
  function cubicDisc(c) { var b = c[1], cc = c[2], d = c[3]; return 18 * b * cc * d - 4 * b * b * b * d + b * b * cc * cc - 4 * cc * cc * cc - 27 * d * d; }   // of x³ + bx² + cx + d
  // A 3×3 over R and over C: the cubic's discriminant says how many roots are real, the ranks decide the repeated ones.
  function classify(A) {
    var co = charPolyN(A), disc = cubicDisc(co), splitR = disc >= 0, diagC, diagR;
    if (disc !== 0) { diagC = true; diagR = splitR; } else { var an = analyse(A); diagC = diagR = !!an.diag; }
    return { co: co, disc: disc, splitR: splitR, splitC: true, diagR: diagR, diagC: diagC };
  }
  function similarTruth(A, B) {   // same χ and the same ranks of the powers of A − λI (the Jordan structure), for integer roots
    var n = A.length;
    if (!same(charPolyN(A), charPolyN(B))) return false;
    var r = intRoots(A), ok = true;
    r.roots.filter(function (x, i) { return r.roots.indexOf(x) === i; }).forEach(function (l) {
      var PA = shift(A, l), PB = shift(B, l), QA = PA, QB = PB, k;
      for (k = 1; k <= n; k++) { if (rank(QA) !== rank(QB)) ok = false; QA = mul(QA, PA); QB = mul(QB, PB); }
    });
    return ok;
  }
  function expsOf(roots) { var ex = {}; roots.forEach(function (l) { ex[l] = (ex[l] || 0) + 1; }); return ex; }

  // ---- §12 ----
  GEN.chi3 = function (rng) {
    for (var t = 0; t < 300; t++) {
      var shape = pick(rng, ['companion', 'shift', 'zeros', 'zeros', 'abj']), A, a = 0, k = 0, b = 0, line = '';
      if (shape === 'companion') {
        var rs = [ri(rng, -2, 3), ri(rng, -2, 3), ri(rng, -2, 3)], cf = polyCoeffs(expsOf(rs));
        A = [[0, 1, 0], [0, 0, 1], [-cf[3] + 0, -cf[2] + 0, -cf[1] + 0]];
      } else if (shape === 'shift') {
        a = ri(rng, -2, 3); k = pick(rng, [-3, -2, -1, 1, 2, 3, 4]);
        A = [[a, 1, 0], [0, a, 1], [k, 0, a]];
      } else if (shape === 'abj') {
        a = ri(rng, -2, 3); b = pick(rng, [-2, -1, 1, 2]);
        A = mat(3, function (i, j) { return (i === j ? a : 0) + b; });
      } else {
        A = mat(3, function () { return ri(rng, -3, 5); });
        var isRow = rng() < 0.5, idx = ri(rng, 0, 2), keep = ri(rng, 0, 2);
        for (var q = 0; q < 3; q++) if (q !== keep) { if (isRow) A[idx][q] = 0; else A[q][idx] = 0; }
        if (isRow ? A[idx][keep] === 0 : A[keep][idx] === 0) { if (isRow) A[idx][keep] = ri(rng, 1, 4); else A[keep][idx] = ri(rng, 1, 4); }
        line = (isRow ? 'row ' : 'column ') + (idx + 1);
      }
      if (isTri(A)) continue;
      var co = charPolyN(A);
      if (!same(co, charPoly(A).map(function (x) { return x + 0; }))) throw new Error('chi3 self-check');
      var ir = intRoots(A), fact = ir.ok ? ' = ' + polyText(expsOf(ir.roots), false) : '', tr = trace(A), dt = det(A);
      var first = shape === 'companion' ? M('Companion matrix', 'the last row ' + vecText(A[2]) + ' = (−c₀, −c₁, −c₂) gives χ = ' + polyExpanded(co) + ' directly')
        : shape === 'shift' ? M('Expand along row 1', 'A = ' + sg(a) + 'I + S with S³ = ' + sg(k) + 'I: det(XI − A) = ' + fac(a) + '³ − ' + sg(k).replace(/^−(.*)$/, '(−$1)') + ' = ' + polyExpanded(co))
        : shape === 'abj' ? M('aI + bJ', 'J has eigenvalues 3, 0, 0: A has ' + sg(a + 3 * b) + ' and ' + sg(a) + ' (double): χ = ' + fac(a + 3 * b) + fac(a) + '²')
        : M('Expand along ' + line + ' (two zeros)', 'only one term survives: χ = ' + polyExpanded(co));
      var meth = [first, M('Factor as you go', ir.ok ? 'integer roots, among the divisors of the constant term: ' + listText(sorted(ir.roots)) + fact : 'no integer root: leave it expanded'),
        M('Check', 'the coefficient of X² is −tr A = ' + sg(-tr) + ' and the constant term is −det A = ' + sg(-dt))];
      return { kind: 'poly', count: 1, mats: [{ name: 'A', rows: A }], prompt: 'Type $\\chi_A$ as an expression in x (expanded or factored)', answer: co, reason: 'χ = ' + polyExpanded(co) + fact, methods: meth };
    }
    throw new Error('chi3: no draw');
  };

  GEN.chiblock = function (rng) {
    var diag4 = rng() < 0.5, B1 = mat(2, function () { return ri(rng, -3, 4); }), B2 = mat(2, function () { return ri(rng, -3, 4); }), A, co, x = ri(rng, -3, 4), col = [ri(rng, -3, 4), ri(rng, -3, 4)], meth, why;
    var q1 = [1, -trace(B1), det(B1)], q2 = [1, -trace(B2), det(B2)];
    if (diag4) {
      A = mat(4, function (i, j) { return i < 2 && j < 2 ? B1[i][j] : i >= 2 && j >= 2 ? B2[i - 2][j - 2] : 0; });
      co = pmulC(q1, q2).map(function (v) { return v + 0; });
      why = 'χ = (' + quad(trace(B1), det(B1)) + ')(' + quad(trace(B2), det(B2)) + ') = ' + polyExpanded(co);
      meth = [M('Block-diagonal: product of the blocks', 'χ = χ₁·χ₂ = (' + quad(trace(B1), det(B1)) + ')(' + quad(trace(B2), det(B2)) + ') = ' + polyExpanded(co)), M('Do not expand a 4×4', 'each 2×2 block gives X² − tr·X + det on its own')];
    } else {
      A = [[B1[0][0], B1[0][1], col[0]], [B1[1][0], B1[1][1], col[1]], [0, 0, x]];
      co = pmulC(q1, [1, -x]).map(function (v) { return v + 0; });
      why = 'χ = (' + quad(trace(B1), det(B1)) + ')' + fac(x) + ' = ' + polyExpanded(co);
      meth = [M('Block-triangular: product of the diagonal blocks', 'the blocks are the 2×2 ' + rowsText(B1) + ' and (' + sg(x) + '): χ = (' + quad(trace(B1), det(B1)) + ')' + fac(x)), M('Expand along the last row', 'the row (0, 0, ' + sg(x) + ') leaves one term: ' + polyExpanded(co))];
    }
    if (!same(co, charPolyN(A))) throw new Error('chiblock self-check');
    meth.push(M('Check', 'the coefficient of X' + (diag4 ? '³' : '²') + ' is −tr A = ' + sg(-trace(A))));
    return { kind: 'poly', count: 1, mats: [{ name: 'A', rows: A }], prompt: 'Type $\\chi_A$ as an expression in x (expanded or factored)', answer: co, reason: why, methods: meth };
  };

  GEN.chicoef = function (rng) {
    var n = pick(rng, [2, 3, 3, 4]), rs = []; for (var i = 0; i < n; i++) rs.push(ri(rng, -3, 4));
    var co = polyCoeffs(expsOf(rs)), tr = -co[1] + 0, dt = (n % 2 ? -1 : 1) * co[n] + 0;
    if (!same([rs.reduce(function (a, b) { return a + b; }, 0), rs.reduce(function (a, b) { return a * b; }, 1)], [tr, dt])) throw new Error('chicoef self-check');
    return { kind: 'ordered', count: 2, mats: [], prompt: 'χ_A = ' + polyExpanded(co) + ' (a ' + n + '×' + n + ' matrix). Type tr A and det A', answer: [tr, dt],
      reason: 'tr = −(coefficient of X^' + (n - 1) + ') = ' + sg(tr) + '; χ(0) = (−1)^' + n + ' det A, so det = ' + sg(dt),
      methods: [M('Read the coefficients', 'the coefficient of X^' + (n - 1) + ' is −tr A, so tr A = ' + sg(tr) + '; the constant term is χ(0) = (−1)^' + n + ' det A = ' + sg(co[n]) + ', so det A = ' + sg(dt)),
        M('Sum and product of the roots', 'if you factor it: the roots add up to tr A and multiply to det A')] };
  };

  GEN.similar = function (rng) {
    for (var t = 0; t < 300; t++) {
      var kind = pick(rng, ['conj', 'conj', 'scalar2', 'jordan3', 'chi', 'chi']), A, B, why, meth;
      if (kind === 'conj') {
        var J = rng() < 0.6 ? eig2Matrix(rng, false).A : upper(rng, shuffle(rng, [-2, -1, 0, 1, 2, 3]).slice(0, 3));
        A = J; B = conj(rng, J); if (JSON.stringify(A) === JSON.stringify(B)) continue;
      } else if (kind === 'scalar2') {
        var a = ri(rng, -3, 5); A = [[a, 0], [0, a]]; B = [[a, pick(rng, [1, 2, -1])], [0, a]]; if (rng() < 0.5) { var tmp = A; A = B; B = tmp; }
      } else if (kind === 'jordan3') {
        var a3 = ri(rng, -3, 5), b3 = ri(rng, -3, 5); A = mat(3, function (i, j) { return i === j ? (i < 2 ? a3 : b3) : 0; }); B = [[a3, 1, 0], [0, a3, 0], [0, 0, b3]]; if (rng() < 0.5) { var tp = A; A = B; B = tp; }
      } else { A = eig2Matrix(rng, false).A; B = eig2Matrix(rng, false).A; }
      var same_ = similarTruth(A, B), cA = charPolyN(A), cB = charPolyN(B), cs = same(cA, cB);
      if (kind === 'chi' && cs) continue;
      if (same_) { why = 'same χ = ' + polyExpanded(cA) + ' and the same structure: both diagonalise to the same D' + (A.length === 2 && kind === 'conj' ? ' (two distinct eigenvalues)' : ''); meth = [M('Same χ, then the structure', 'χ_A = χ_B = ' + polyExpanded(cA) + (A.length === 2 ? ', two distinct eigenvalues: both are similar to the same diagonal matrix' : ', the ranks of A − λI and B − λI agree')), M('Same invariants', 'tr, det, rank(A − λI) all agree')]; }
      else if (!cs) { why = 'χ_A = ' + polyExpanded(cA) + ' ≠ χ_B = ' + polyExpanded(cB) + ': different, so not similar'; meth = [M('Compare χ', 'χ_A = ' + polyExpanded(cA) + ', χ_B = ' + polyExpanded(cB) + ': different, so not similar'), M('Compare tr and det', 'tr: ' + sg(trace(A)) + ' against ' + sg(trace(B)) + ', det: ' + sg(det(A)) + ' against ' + sg(det(B)))]; }
      else { var l0 = intRoots(A).roots[0]; why = 'same χ = ' + polyExpanded(cA) + ' but rk(A − ' + sg(l0) + 'I) = ' + rank(shift(A, l0)) + ' and rk(B − ' + sg(l0) + 'I) = ' + rank(shift(B, l0)) + ': not similar (the converse is false)'; meth = [M('Same χ, then rk(A − λI)', 'χ equal; for λ = ' + sg(l0) + ': rk(A − λI) = ' + rank(shift(A, l0)) + ', rk(B − λI) = ' + rank(shift(B, l0)) + ': different, so not similar'), M('A scalar matrix is only similar to itself', 'P⁻¹(cI)P = cI')]; }
      return { kind: 'yn', count: 1, mats: [{ name: 'A', rows: A }, { name: 'B', rows: B }], prompt: 'Are $A$ and $B$ similar ($B = P^{-1}AP$ for some $P$)?', answer: same_ ? 'y' : 'n', reason: why, methods: meth };
    }
    throw new Error('similar: no draw');
  };

  // ---- §13 ----
  GEN.chred = function (rng) {
    for (var t = 0; t < 200; t++) {
      var A = mat(2, function () { return ri(rng, -3, 4); }), tr = trace(A), dt = det(A), n = pick(rng, [3, 3, 4, 5]);
      if (A[0][1] === 0 && A[1][0] === 0 && A[0][0] === A[1][1]) continue;
      var a = 1, b = 0, steps = [], k;
      for (k = 2; k <= n; k++) { var na = tr * a + b, nb = -dt * a; a = na; b = nb; steps.push('A' + (['', '', '²', '³', '⁴', '⁵'][k]) + ' = ' + (a === 1 ? '' : a === -1 ? '−' : sg(a)) + 'A ' + (b < 0 ? '− ' : '+ ') + Math.abs(b) + 'I'); }
      var lhs = mpow(A, n), rhs = mat(2, function (i, j) { return a * A[i][j] + (i === j ? b : 0); });
      if (JSON.stringify(lhs) !== JSON.stringify(rhs)) throw new Error('chred self-check');
      return { kind: 'ordered', count: 2, mats: [{ name: 'A', rows: A }], prompt: 'For $n = ' + n + '$: $A^n = a_n A + b_n I$. Type $a_n$ and $b_n$ (use A² = tr(A)·A − det(A)·I)', answer: [a, b],
        reason: 'A² = ' + sg(tr) + 'A − (' + sg(dt) + ')I; ' + steps[steps.length - 1],
        methods: [M('Reduce with A² = tr·A − det·I', 'A² = ' + sg(tr) + 'A − (' + sg(dt) + ')I; each step: a′ = tr·a + b, b′ = −det·a → ' + steps.join(', ')), M('Compute Aⁿ directly', 'Aⁿ = ' + rowsText(lhs) + ', then read a and b off (a from an off-diagonal entry)')] };
    }
    throw new Error('chred: no draw');
  };

  function cx(c, v) { var a = Math.abs(c); return (c < 0 ? '− ' : '+ ') + (a === 1 ? '' : a) + v; }
  GEN.inv3 = function (rng) {
    for (var t = 0; t < 400; t++) {
      var A = mat(3, function () { return ri(rng, -2, 3); }), dt = det(A);
      if (dt === 0 || Math.abs(dt) > 12) continue;
      var co = charPolyN(A), A2 = mul(A, A), i = ri(rng, 0, 2), j = ri(rng, 0, 2), c2 = co[1], c1 = co[2], c0 = co[3];
      var num = -(A2[i][j] + c2 * A[i][j] + (i === j ? c1 : 0)), ans = rat(num, c0), cof = ((i + j) % 2 ? -1 : 1) * minor(A, j, i), chk = rat(cof, dt);
      if (!req(ans, chk)) throw new Error('inv3 self-check');
      return { kind: 'rats', count: 1, mats: [{ name: 'A', rows: A }], prompt: 'χ_A = ' + polyExpanded(co) + '. Entry (' + (i + 1) + ', ' + (j + 1) + ') of $A^{-1}$ (a fraction a/b is fine)', answer: [ans],
        reason: 'A(A² ' + cx(c2, 'A') + ' ' + cx(c1, 'I') + ') = ' + sg(-c0) + 'I → A⁻¹ = (A² ' + cx(c2, 'A') + ' ' + cx(c1, 'I') + ')/(' + sg(-c0) + ') → ' + rText(ans),
        methods: [M('From χ(A) = 0', 'A³ + c₂A² + c₁A + c₀I = 0 with c₂ = ' + sg(c2) + ', c₁ = ' + sg(c1) + ', c₀ = ' + sg(c0) + ': A⁻¹ = −(A² + c₂A + c₁I)/c₀; entry (' + (i + 1) + ', ' + (j + 1) + ') = ' + sg(num) + '/' + sg(c0) + ' = ' + rText(ans)),
          M('Adjugate', 'cofactor C_' + (j + 1) + (i + 1) + ' / det A = ' + sg(cof) + '/' + sg(dt) + ' = ' + rText(ans))] };
    }
    throw new Error('inv3: no draw');
  };

  GEN.ncand = function (rng) {
    for (var t = 0; t < 200; t++) {
      var ls = shuffle(rng, [-3, -2, -1, 0, 1, 2, 3, 4]).slice(0, ri(rng, 2, 3)), ex = {}, left = ri(rng, 3, 4);
      ls.forEach(function (l) { ex[l] = 1; });
      left -= ls.length; while (left > 0) { ex[pick(rng, ls)]++; left--; }
      var total = Object.keys(ex).reduce(function (a, l) { return a + ex[l]; }, 0);
      if (total < 3 || total > 4) continue;
      var ms = Object.keys(ex).sort(function (a, b) { return a - b; }).map(function (l) { return ex[l]; }), count = ms.reduce(function (a, b) { return a * b; }, 1);
      var divs = [], rec = function (i, e) { if (i === ls.length) { divs.push(e.slice()); return; } var l = Object.keys(ex).sort(function (a, b) { return a - b; })[i]; for (var k = 1; k <= ex[l]; k++) { e[i] = k; rec(i + 1, e); } };
      rec(0, []);
      divs.sort(function (x, y) { return x.reduce(function (a, c) { return a + c; }, 0) - y.reduce(function (a, c) { return a + c; }, 0); });
      var keys = Object.keys(ex).sort(function (a, b) { return a - b; }), list = divs.map(function (e) { var o = {}; keys.forEach(function (l, i) { o[l] = e[i]; }); return polyText(o, false); });
      return { kind: 'num', count: 1, mats: [], prompt: 'χ_A = ' + polyText(ex, false) + '. How many candidates for $P_A$ are there (the divisors of χ containing every eigenvalue)?', answer: [count],
        reason: 'exponents from 1 to the multiplicity: ' + ms.join(' × ') + ' = ' + count + ' candidates: ' + list.join(', '),
        methods: [M('Each eigenvalue appears, with an exponent from 1 to its multiplicity', 'multiplicities ' + ms.join(', ') + ' → ' + ms.join(' × ') + ' = ' + count + ' candidates: ' + list.join(', ')), M('Then test from the smallest', 'the first candidate that annihilates A is P_A (degree ≥ the number of distinct roots)')] };
    }
    throw new Error('ncand: no draw');
  };

  // ---- §14 ----
  GEN.mult = function (rng) {
    for (var t = 0; t < 300; t++) {
      var shape = pick(rng, ['abj', 'diagaab', 'jordan2b', 'jordan3']), A, a = ri(rng, -2, 3), b = pick(rng, [-2, -1, 1, 2]), c2 = ri(rng, -2, 3);
      if (shape === 'abj') A = mat(3, function (i, j) { return (i === j ? a : 0) + b; });
      else if (shape === 'diagaab') { if (c2 === a) continue; A = conj(rng, mat(3, function (i, j) { return i === j ? (i < 2 ? a : c2) : 0; })); }
      else if (shape === 'jordan2b') { if (c2 === a) continue; A = conj(rng, [[a, 1, 0], [0, a, 0], [0, 0, c2]]); }
      else A = conj(rng, [[a, 1, 0], [0, a, 1], [0, 0, a]]);
      if (isTri(A)) continue;
      var an = analyse(A);
      if (!an.ok) continue;
      var rep = an.distinct.filter(function (l) { return an.info[l].alg > 1; }), l = rep.length && rng() < 0.8 ? pick(rng, rep) : pick(rng, an.distinct), m = an.info[l].alg, g = an.info[l].geo, n = 3;
      var chiTxt = polyText(expsOf(an.roots), false), dims = rep.map(function (x) { return 'λ = ' + sg(x) + ': m = ' + an.info[x].alg + ', g = ' + an.info[x].geo; }).join('; ');
      if (rng() < 0.55) {
        return { kind: 'ordered', count: 2, mats: [{ name: 'A', rows: A }], prompt: 'Type the algebraic and geometric multiplicities $(m_\\lambda, g_\\lambda)$ of $\\lambda = ' + l + '$', answer: [m, g],
          reason: 'χ = ' + chiTxt + ' → m = ' + m + '; rk(' + AmL(l) + ') = ' + (n - g) + ' → g = ' + n + ' − ' + (n - g) + ' = ' + g,
          methods: [M('m from χ', 'χ = ' + chiTxt + ': ' + sg(l) + ' is a root of multiplicity ' + m + ' (tr and det check the factors)'), M('g = n − rk(A − λI)', 'rk(' + AmL(l) + ') = ' + (n - g) + ' → g = ' + g), M('Check', '1 ≤ g ≤ m: 1 ≤ ' + g + ' ≤ ' + m)], check: function () { return rank(shift(A, l)) === n - g; } };
      }
      if (!rep.length) continue;
      return { kind: 'yn', count: 1, mats: [{ name: 'A', rows: A }], prompt: 'Diagonalisable over $\\mathbb{R}$? (compare $m_\\lambda$ and $g_\\lambda$)', answer: an.diag ? 'y' : 'n',
        reason: 'χ = ' + chiTxt + '; ' + dims + (an.diag ? ': g = m for every multiple root → diagonalisable' : ': g < m for a multiple root → not diagonalisable'),
        methods: [M('Criterion: χ split and g = m for every multiple root', 'χ = ' + chiTxt + ' is split; ' + dims + (an.diag ? ': all equal → yes' : ': one is smaller → no')), M('Simple roots are automatically fine', 'only the multiple roots need the rank test')] };
    }
    throw new Error('mult: no draw');
  };

  GEN.splitfield = function (rng) {
    for (var t = 0; t < 300; t++) {
      var shape = pick(rng, ['rotscalar', 'shift', 'jordanreal', 'distinct', 'repeatdiag']), A, why1 = '';
      if (shape === 'rotscalar') {
        var p = ri(rng, -2, 2), q = pick(rng, [1, 1, 2, 3, -1, -2]), r = ri(rng, -2, 4), B = rng() < 0.4 ? [[0, -1], [1, 0]] : [[p, -q], [q, p]], front = rng() < 0.5;
        A = mat(3, function (i, j) { return front ? (i < 2 && j < 2 ? B[i][j] : i === 2 && j === 2 ? r : 0) : (i > 0 && j > 0 ? B[i - 1][j - 1] : i === 0 && j === 0 ? r : 0); });
        why1 = 'the 2×2 block has tr² − 4 det = ' + sg(Math.pow(trace(B), 2) - 4 * det(B)) + ' < 0: two non-real roots';
      } else if (shape === 'shift') {
        var s = ri(rng, -2, 3), kk = pick(rng, [-3, -2, -1, 1, 2, 3, 4]); A = [[s, 1, 0], [0, s, 1], [kk, 0, s]];
        why1 = 'χ = (X − ' + sg(s) + ')³ − ' + sg(kk) + ': one real root and two non-real ones';
      } else if (shape === 'jordanreal') { var j1 = ri(rng, -2, 3), j2 = ri(rng, -2, 3); A = [[j1, 1, 0], [0, j1, 0], [0, 0, j2]]; if (j1 === j2) A[2][2] = j2 + 1; }
      else if (shape === 'distinct') A = upper(rng, shuffle(rng, [-2, -1, 0, 1, 2, 3]).slice(0, 3));
      else { var u = ri(rng, -2, 3), w = ri(rng, -2, 3); A = mat(3, function (i, j) { return i === j ? (i < 2 ? u : w) : 0; }); if (u === w) continue; }
      var cl = classify(A), what = pick(rng, ['splitR', 'diagR', 'diagR', 'diagC', 'diagC']), ans = what === 'splitR' ? cl.splitR : what === 'diagR' ? cl.diagR : cl.diagC;
      var ask = { splitR: 'Is $\\chi_A$ split over $\\mathbb{R}$ (all its roots real)?', diagR: 'Is $A$ diagonalisable over $\\mathbb{R}$?', diagC: 'Is $A$ diagonalisable over $\\mathbb{C}$?' }[what];
      var meth = [], expl;
      if (!cl.splitR) {
        expl = what === 'splitR' ? 'non-real roots: not split over R' : what === 'diagR' ? 'non-real roots: not diagonalisable over R' : 'three distinct roots over C: diagonalisable over C';
        meth = [M('Is χ split over R?', (why1 || 'the discriminant of χ is ' + sg(cl.disc) + ' < 0') + ' → not split over R'), M('Over C', 'χ has three distinct roots over C: diagonalisable over C (shortcut)')];
        if (what === 'diagC') meth.reverse();
      } else if (cl.disc > 0) { expl = 'three distinct real roots: yes'; meth = [M('Shortcut: n distinct eigenvalues', 'χ has three distinct real roots (discriminant ' + cl.disc + ' > 0): split over R, and diagonalisable over R and C')]; }
      else { var an = analyse(A), badl = an.distinct.filter(function (x) { return an.info[x].geo < an.info[x].alg; })[0]; expl = cl.diagR ? 'g = m for the double root: yes' : 'g < m for λ = ' + sg(badl) + ': no (even over C)';
        meth = [M('χ is split; compare g and m', 'the double root: ' + (cl.diagR ? 'g = m' : 'λ = ' + sg(badl) + ' has m = ' + an.info[badl].alg + ' but g = ' + an.info[badl].geo)), M('Over C', 'the roots are real already, so C changes nothing')]; }
      return { kind: 'yn', count: 1, mats: [{ name: 'A', rows: A }], prompt: 'χ_A = ' + polyExpanded(cl.co) + '. ' + ask, answer: ans ? 'y' : 'n', reason: expl, methods: meth };
    }
    throw new Error('splitfield: no draw');
  };

  // ---------- exam chains: one matrix, the sheet's whole sequence ----------
  // The sheet repeats matrices on purpose, so an exam exercise is a chain: tr and det → eigenvalues → eigenvectors →
  // diagonalisable? → P and D → Aⁿ → A⁻¹ (or, for a Jordan block: eigenvalue → E_λ → dim → no → P_A → Aⁿ). Each step is a
  // question like any other (methods, reason), and carries what the earlier steps found (q.chain.known).
  function chainSteps(seed) {
    var rng = G.mulberry32(seed >>> 0), steps = [], known = [], A, Am;
    function add(o, note) { o.chain = { known: known.slice() }; steps.push(o); if (note) known.push(note); }
    function eigenvector(B, lam, row0) {
      var v = nullBasis(B)[0], test = function (x) { return x.some(function (c) { return !rzero(c); }) && matVecR(B, x).every(rzero); };
      var rw = B[0].some(function (x) { return x !== 0; }) ? B[0] : B[1];
      return { v: v, test: test, meth: [M('Perpendicular to a row', row0 + ' = ' + rowsText(B) + ': the row (' + rw.map(sg).join(' ') + ') gives v = (' + sg(-rw[1]) + ', ' + sg(rw[0]) + ') up to a multiple'),
        M('Solve (A − λI)X = 0', 'free variable = 1: ' + vecText(v)), M('Check', 'A·' + vecText(v) + ' = ' + sg(lam) + '·' + vecText(v))] };
    }
    var kr = rng();
    if (kr < 0.5) {
      var e = eig2Matrix(rng, false), r = e.roots[0], s = e.roots[1], tr = trace(e.A), dt = det(e.A), n = pick(rng, [2, 3, 4]);
      A = e.A; Am = [{ name: 'A', rows: A }];
      var Br = shift(A, r), Bs = shift(A, s), er = eigenvector(Br, r, AmL(r)), es = eigenvector(Bs, s, AmL(s)), P = [[er.v[0], es.v[0]], [er.v[1], es.v[1]]];
      var an = (Math.pow(r, n) - Math.pow(s, n)) / (r - s), bn = Math.pow(r, n) - an * r;
      add({ name: 'Trace and determinant', kind: 'ordered', count: 2, mats: Am, prompt: 'Type tr and det of $A$, in that order', answer: [tr, dt], reason: 'tr = ' + sg(tr) + ', det = ' + sg(dt),
        methods: [M('Trace and 2×2 determinant', 'tr = a + d = ' + sg(tr) + '; det = ad − bc = ' + sg(dt))], trick: TRICK.trdet }, 'tr = ' + sg(tr) + ', det = ' + sg(dt));
      add({ name: 'Eigenvalues', kind: 'nums', count: 2, mats: Am, prompt: 'Eigenvalues of $A$', answer: [r, s], reason: 'tr = ' + sg(tr) + ', det = ' + sg(dt) + ' → ' + rootsReason(r, s),
        methods: [M('Sum and product', 'with tr = ' + sg(tr) + ' and det = ' + sg(dt) + ': ' + rootsReason(r, s)), M('Characteristic polynomial', 'χ = ' + quad(tr, dt) + ' = ' + fac(r) + fac(s))], trick: TRICK.eig2 }, 'eigenvalues ' + rootsReason(r, s));
      add({ name: 'Eigenspace', kind: 'vec', count: 2, mats: Am, prompt: 'Type a non-zero vector of $E_{' + r + '}$ (eigenvalue $' + r + '$)', answer: er.v, test: er.test, reason: 'Ker(' + AmL(r) + ') = ⟨' + vecText(er.v) + '⟩', methods: er.meth, trick: TRICK.eigsp },
        'E_' + sg(r) + ' = ⟨' + vecText(er.v) + '⟩');
      add({ name: 'Eigenspace', kind: 'vec', count: 2, mats: Am, prompt: 'Type a non-zero vector of $E_{' + s + '}$ (eigenvalue $' + s + '$)', answer: es.v, test: es.test, reason: 'Ker(' + AmL(s) + ') = ⟨' + vecText(es.v) + '⟩', methods: es.meth, trick: TRICK.eigsp },
        'E_' + sg(s) + ' = ⟨' + vecText(es.v) + '⟩');
      add({ name: 'Diagonalisable?', kind: 'yn', count: 1, mats: Am, prompt: 'Diagonalisable over $\\mathbb{R}$?', answer: 'y', reason: 'two distinct eigenvalues → diagonalisable',
        methods: [M('Shortcut: n distinct eigenvalues', 'eigenvalues ' + rootsReason(r, s) + ' in dimension 2'), M('Test B', 'dim E_' + sg(r) + ' + dim E_' + sg(s) + ' = 1 + 1 = 2')], trick: TRICK.diag }, 'diagonalisable');
      add({ name: 'P and D', kind: 'ordered', count: 2, mats: [{ name: 'A', rows: A }, { name: 'P', rows: P }], prompt: 'The columns of $P$ are the eigenvectors you found. Type the diagonal of $D$ ($P^{-1}AP = D$)', answer: [r, s],
        reason: 'column 1 is for ' + sg(r) + ', column 2 for ' + sg(s), methods: [M('Same order as the columns', 'D = diag(' + sg(r) + ', ' + sg(s) + '): the j-th eigenvalue goes with the j-th column of P')], trick: TRICK.diagpd },
        'P = ' + rowsText(P) + ', D = diag(' + sg(r) + ', ' + sg(s) + ')');
      var chm = M('Cayley–Hamilton recurrence', 'A² = tr·A − det·I = ' + sg(tr) + 'A − (' + sg(dt) + ')I; each step: a′ = tr·a + b, b′ = −det·a → aₙ = ' + sg(an) + ', bₙ = ' + sg(bn));
      var solve = M('Solve rⁿ = aₙr + bₙ, sⁿ = aₙs + bₙ', 'roots ' + sg(r) + ', ' + sg(s) + ' (step 2): aₙ = (rⁿ − sⁿ)/(r − s) = ' + sg(an) + ', bₙ = rⁿ − aₙr = ' + sg(bn));
      add({ name: 'Powers', kind: 'ordered', count: 2, mats: Am, prompt: 'For $n = ' + n + '$: $A^n = a_n A + b_n I$. Type $a_n$ and $b_n$', answer: [an, bn], reason: 'aₙ = (rⁿ − sⁿ)/(r − s) = ' + sg(an) + ', bₙ = rⁿ − aₙr = ' + sg(bn),
        methods: n === 2 ? [chm, solve] : [solve, chm], trick: TRICK.pown }, 'A^' + n + ' = ' + sg(an) + 'A + ' + sg(bn) + 'I');
      if (dt !== 0) {
        var adj = [[A[1][1], -A[0][1]], [-A[1][0], A[0][0]]], i = ri(rng, 0, 1), j = ri(rng, 0, 1), ans = rat(adj[i][j], dt);
        add({ name: 'Inverse', kind: 'rats', count: 1, mats: Am, prompt: 'Entry (' + (i + 1) + ', ' + (j + 1) + ') of $A^{-1}$ (a fraction a/b is fine)', answer: [ans], reason: 'A⁻¹ = (tr·I − A)/det → ' + rText(ans),
          methods: [M('Cayley–Hamilton', 'A² − ' + sg(tr) + 'A + ' + sg(dt) + 'I = 0, so A⁻¹ = (' + sg(tr) + 'I − A)/' + sg(dt) + ': entry (' + (i + 1) + ', ' + (j + 1) + ') = ' + rText(ans)), M('Adjugate', 'A⁻¹ = (1/' + sg(dt) + ')·[[d, −b], [−c, a]]')], trick: TRICK.invpoly });
      } else {
        add({ name: 'Invertible?', kind: 'yn', count: 1, mats: Am, prompt: 'Is $A$ invertible?', answer: 'n', reason: 'det = 0 (and 0 is an eigenvalue): not invertible',
          methods: [M('Read the eigenvalues', 'one of ' + rootsReason(r, s) + ' is 0: not invertible'), M('Determinant', 'det = ' + sg(dt))], trick: TRICK.invpoly });
      }
    } else if (kr < 0.75) {
      var a = ri(rng, -3, 5), b = pick(rng, [1, 2, -1]), m = ri(rng, 2, 5);
      A = [[a, b], [0, a]]; Am = [{ name: 'A', rows: A }];
      var Bj = shift(A, a), ej = eigenvector(Bj, a, AmL(a)), val = m * Math.pow(a, m - 1) * b;
      if (mpow(A, m)[0][1] !== val) throw new Error('chain jordan self-check');
      add({ name: 'Eigenvalues', kind: 'nums', count: 2, mats: Am, prompt: 'Eigenvalues of $A$ (two, repeats allowed)', answer: [a, a], reason: 'triangular: the diagonal entries ' + sg(a) + ', ' + sg(a),
        methods: [M('Triangular matrix', 'the eigenvalues are the diagonal entries: ' + sg(a) + ', ' + sg(a)), M('Characteristic polynomial', 'χ = ' + fac(a) + '²')], trick: TRICK.tri3 }, 'eigenvalue ' + sg(a) + ' (double)');
      add({ name: 'Eigenspace', kind: 'vec', count: 2, mats: Am, prompt: 'Type a non-zero vector of $E_{' + a + '}$ (eigenvalue $' + a + '$)', answer: ej.v, test: ej.test, reason: 'Ker(' + AmL(a) + ') = ⟨' + vecText(ej.v) + '⟩', methods: ej.meth, trick: TRICK.eigsp },
        'E_' + sg(a) + ' = ⟨' + vecText(ej.v) + '⟩');
      add({ name: 'Eigenspace dimension', kind: 'num', count: 1, mats: Am, prompt: 'dim $E_{' + a + '}$', answer: [1], reason: 'rk(' + AmL(a) + ') = 1 → dim E = 2 − 1 = 1 (multiplicity 2)',
        methods: [M('Rank–nullity', 'dim E = n − rk(' + AmL(a) + ') = 2 − 1 = 1'), M('Compare with the multiplicity', 'multiplicity 2, dim E ≤ multiplicity')], trick: TRICK.eigsp }, 'dim E_' + sg(a) + ' = 1 < 2');
      add({ name: 'Diagonalisable?', kind: 'yn', count: 1, mats: Am, prompt: 'Diagonalisable over $\\mathbb{R}$?', answer: 'n', reason: 'dim E = 1 < multiplicity 2: not diagonalisable',
        methods: [M('Test B', 'dim E_' + sg(a) + ' = 1 < 2 (previous step): no'), M('Shortcut: non-scalar with one eigenvalue', 'A ≠ ' + sg(a) + 'I, so P_A = ' + fac(a) + '²: a repeated factor')], trick: TRICK.diag }, 'not diagonalisable');
      var truth = {}; truth[a] = 2;
      var opts = [truth, (function () { var o = {}; o[a] = 1; return o; })(), (function () { var o = {}; o[a] = 3; return o; })(), (function () { var o = {}; o[a === 0 ? 1 : -a] = 2; return o; })()];
      var order = shuffle(rng, [0, 1, 2, 3]);
      add({ name: 'Minimal polynomial', kind: 'choice', count: 1, mats: Am, prompt: 'Minimal polynomial $P_A$?', answer: order.indexOf(0), choices: order.map(function (k) { return { tex: polyText(opts[k], true), text: polyText(opts[k], false) }; }),
        reason: 'A ≠ ' + sg(a) + 'I so deg ≥ 2; (A − ' + sg(a) + 'I)² = 0 → P_A = ' + polyText(truth, false),
        methods: [M('Non-scalar, one eigenvalue', 'deg P_A ≥ 2 and P_A divides χ = ' + polyText(truth, false) + ': P_A = ' + polyText(truth, false)), M('Test the divisors', fac(a) + ' ≠ 0, ' + fac(a) + '² kills A (N² = 0)')], trick: TRICK.minpoly }, 'P_A = ' + polyText(truth, false));
      add({ name: 'Powers', kind: 'num', count: 1, mats: Am, prompt: 'Entry (1, 2) of $A^{' + m + '}$', answer: [val], reason: 'A = ' + sg(a) + 'I + N with N² = 0: Aⁿ = ' + sg(a) + 'ⁿI + n·' + sg(a) + 'ⁿ⁻¹N → ' + m + '·' + sg(Math.pow(a, m - 1)) + '·' + sg(b),
        methods: [M('A = aI + N, N² = 0', 'Aⁿ = aⁿI + n·aⁿ⁻¹N: entry (1, 2) = ' + m + '·' + sg(Math.pow(a, m - 1)) + '·' + sg(b) + ' = ' + sg(val)), M('Compute A², A³', 'guess the pattern and prove it by induction')], trick: TRICK.pow });
    } else {
      // 3×3, not triangular, with a double eigenvalue: χ → eigenvalues → (m, g) → diagonalisable? → P_A (sections 12, 5, 14, 7, 4)
      var a4 = ri(rng, -2, 3), c4 = ri(rng, -2, 3), nonDiag = rng() < 0.5;
      while (c4 === a4) c4 = ri(rng, -2, 3);
      A = conj(rng, nonDiag ? [[a4, 1, 0], [0, a4, 0], [0, 0, c4]] : mat(3, function (i, j) { return i === j ? (i < 2 ? a4 : c4) : 0; })); Am = [{ name: 'A', rows: A }];
      var an4 = analyse(A), co4 = charPolyN(A), exps4 = expsOf(an4.roots), chi4 = polyText(exps4, false), g4 = an4.info[a4].geo, minE = {};
      an4.distinct.forEach(function (l) { minE[l] = an4.minExps[l]; });
      add({ name: 'Characteristic polynomial', kind: 'poly', count: 1, mats: Am, prompt: 'Type $\\chi_A$ as an expression in x (expanded or factored)', answer: co4, reason: 'χ = ' + polyExpanded(co4) + ' = ' + chi4,
        methods: [M('Expand along the row or column with the most zeros', 'factor as you go: χ = ' + polyExpanded(co4)), M('Check', 'the coefficient of X² is −tr A = ' + sg(-trace(A)) + ', the constant term is −det A = ' + sg(-det(A)))], trick: TRICK.chi3 }, 'χ = ' + chi4);
      add({ name: 'Eigenvalues', kind: 'nums', count: 3, mats: Am, prompt: 'Eigenvalues of $A$ (three, repeats allowed)', answer: sorted(an4.roots), reason: 'the roots of χ = ' + chi4,
        methods: [M('Read the factors of χ', 'χ = ' + chi4 + ' (step 1): ' + listText(sorted(an4.roots)))], trick: TRICK.tri3 }, 'eigenvalues ' + listText(sorted(an4.roots)));
      add({ name: 'Multiplicities', kind: 'ordered', count: 2, mats: Am, prompt: 'Type $(m_\\lambda, g_\\lambda)$ for $\\lambda = ' + a4 + '$', answer: [2, g4], reason: 'm = 2 from χ; rk(' + AmL(a4) + ') = ' + (3 - g4) + ' → g = ' + g4,
        methods: [M('m from χ', 'χ = ' + chi4 + ': ' + sg(a4) + ' has multiplicity 2'), M('g = n − rk(A − λI)', 'rk(' + AmL(a4) + ') = ' + (3 - g4) + ' → g = ' + g4), M('Check', '1 ≤ g ≤ m')], trick: TRICK.mult },
        'm = 2, g = ' + g4 + ' for λ = ' + sg(a4));
      add({ name: 'Diagonalisable?', kind: 'yn', count: 1, mats: Am, prompt: 'Diagonalisable over $\\mathbb{R}$?', answer: an4.diag ? 'y' : 'n', reason: an4.diag ? 'g = m = 2 for the double root, the other root is simple: yes' : 'g = ' + g4 + ' < m = 2: no',
        methods: [M('Criterion: χ split and g = m for every multiple root', 'm = 2, g = ' + g4 + ' for λ = ' + sg(a4) + (an4.diag ? ': equal, and the other root is simple → yes' : ': g < m → no'))], trick: TRICK.diag }, an4.diag ? 'diagonalisable' : 'not diagonalisable');
      add({ name: 'Minimal polynomial', kind: 'poly', count: 1, mats: Am, prompt: 'Type the minimal polynomial $P_A$ as an expression in x', answer: polyCoeffs(minE), reason: 'P_A = ' + polyText(minE, false),
        methods: [M('Candidates: divisors of χ containing every eigenvalue', 'χ = ' + chi4 + (an4.diag ? ': g = m, so the double root has exponent 1: ' : ': g < m, so the double root keeps exponent 2: ') + polyText(minE, false))], trick: TRICK.minpolytype });
    }
    steps.forEach(function (st, k) {
      st.drill = 'chain'; st.seed = seed >>> 0; st.chain.step = k; st.chain.of = steps.length;
      if (Array.isArray(st.answer) && st.kind !== 'rats') st.answer = st.answer.map(function (x) { return x === 0 ? 0 : x; });
      st.shown = plainShown(st); st.answerText = answerPlain(st);
    });
    return steps;
  }

  // ---------- questions ----------

  function plainShown(g) {
    var m = g.mats.map(function (x) { return x.name + ' = ' + (x.rows[0].length === 1 ? vecText(x.rows.map(function (r) { return r[0]; })) : rowsText(x.rows)); }).join(', ');
    var p = g.prompt.replace(/\$/g, '').replace(/\\mathbb\{([RC])\}/g, '$1').replace(/\\lambda/g, 'λ').replace(/\\chi/g, 'χ').replace(/\\,/g, ' ').replace(/_\{([^}]*)\}/g, '_$1').replace(/\^\{(-?\d+)\}/g, function (_, e) { return e === '-1' ? '⁻¹' : '^' + e; }).replace(/\^n/g, 'ⁿ').replace(/-(?=\d)/g, '−');
    return (m ? m + ': ' : '') + p;
  }
  function answerPlain(g) {
    if (g.kind === 'yn') return g.answer === 'y' ? 'yes' : 'no';
    if (g.kind === 'choice') return g.choices[g.answer].text;
    if (g.kind === 'vec') return vecText(g.answer) + ' (or any multiple)';
    if (g.kind === 'rats') return g.answer.map(rText).join(' ');
    if (g.kind === 'poly') return polyExpanded(g.answer);
    if (g.answer === 'n') return 'not an eigenvector';
    return g.answer.map(sg).join(' ');
  }

  // A question for (drill, seed): same every time. verified: the answer was recomputed by an independent route.
  function make(drill, seed, step) {
    if (drill === 'chain') { var st = chainSteps(seed)[step || 0]; if (!st) throw new Error('chain step ' + step); return st; }
    if (!GEN[drill]) throw new Error('Unknown drill ' + drill);
    var rng = G.mulberry32(seed >>> 0), g = GEN[drill](rng);
    if (g.check && !g.check()) throw new Error(drill + ' seed ' + seed + ': generated answer failed its check');
    if (!g.methods || !g.methods.length) throw new Error(drill + ': no methods');
    if (Array.isArray(g.answer) && g.kind !== 'rats') g.answer = g.answer.map(function (x) { return x === 0 ? 0 : x; });   // never −0
    g.drill = drill; g.seed = seed >>> 0; g.name = NAME[drill]; g.trick = TRICK[drill];
    g.shown = plainShown(g); g.answerText = answerPlain(g);
    return g;
  }
  function newSeed() { return Math.floor(Math.random() * 4294967296) >>> 0; }

  // ---------- answers ----------

  function toks(text) { return String(text === null || text === undefined ? '' : text).replace(/[−–—]/g, '-').replace(/\band\b/gi, ' ').trim().split(/[\s,;]+/).filter(Boolean); }
  function ints(text) { var t = toks(text); return t.length && t.every(function (p) { return /^[+-]?\d+$/.test(p); }) ? t.map(Number) : null; }
  // A typed polynomial as a function of x (X, ², ³, − and the products are understood), or null when it cannot be read.
  function polyFn(text) {
    var t = String(text).toLowerCase().replace(/[−–—]/g, '-').replace(/²/g, '^2').replace(/³/g, '^3').replace(/⁴/g, '^4').replace(/⁵/g, '^5').replace(/[·×]/g, '*').trim();
    if (!t) return null;
    var E = AT.Expr || (typeof module !== 'undefined' ? require('./expr.js') : null), f = E ? E.fnOf(t) : null;
    if (!f) return null;
    try { var v = f(1); return typeof v === 'number' && isFinite(v) ? f : null; } catch (e) { return null; }
  }
  function parseRat(t) {
    var m;
    if ((m = /^([+-]?\d+)$/.exec(t))) return rat(Number(m[1]));
    if ((m = /^([+-]?\d+)\/(\d+)$/.exec(t))) return Number(m[2]) ? rat(Number(m[1]), Number(m[2])) : null;
    if ((m = /^([+-]?)(\d*)\.(\d+)$/.exec(t))) { var d = Math.pow(10, m[3].length), n = Number(m[2] || 0) * d + Number(m[3]); return rat(m[1] === '-' ? -n : n, d); }
    return null;
  }
  function rats(text) { var t = toks(text), out = t.map(parseRat); return t.length && out.every(function (x) { return x !== null; }) ? out : null; }
  // The typed answer as a value, or null when it cannot be read as an answer to this kind of question.
  function parse(q, text) {
    var t = String(text === null || text === undefined ? '' : text).trim().toLowerCase();
    if (q.kind === 'yn') return /^(y|yes|oui|1)$/.test(t) ? 'y' : /^(n|no|non|0)$/.test(t) ? 'n' : null;
    if (q.kind === 'choice') return /^[1-4]$/.test(t) ? Number(t) - 1 : null;
    if (q.kind === 'lam' && /^(n|no|non|none|x)$/.test(t)) return 'n';
    if (q.kind === 'poly') return polyFn(t);
    if (q.kind === 'rats' || q.kind === 'vec') { var rv = rats(t); return rv && rv.length === q.count ? rv : null; }
    var v = ints(t);
    if (!v) return null;
    if (q.kind === 'nums') return v.length === q.count ? sorted(v) : null;
    if (q.kind === 'ordered') return v.length === q.count ? v : null;
    return v.length === 1 ? [v[0]] : null;   // num, lam
  }
  function isRight(q, v) {
    if (v === null) return false;
    if (q.kind === 'vec') return !!q.test(v);
    if (q.kind === 'poly') { try { return typeof v === 'function' && [-3, -2, -1, 0, 1, 2, 3, 4].every(function (x) { return Math.abs(v(x) - evalPoly(q.answer, x)) < 1e-6; }); } catch (e) { return false; } }
    if (q.kind === 'rats') return v.length === q.answer.length && v.every(function (x, i) { return req(x, q.answer[i]); });
    if (q.kind === 'yn' || q.kind === 'choice' || v === 'n' || q.answer === 'n') return v === q.answer;
    return same(v, q.kind === 'nums' ? sorted(q.answer) : q.answer);
  }
  function check(q, text) { var v = parse(q, text); return { ok: isRight(q, v), value: v }; }

  // ---------- reflex targets, mastery, the weakest drills, the misses to replay ----------

  // Seconds a prepared person needs for one question of each drill (the "reflex" target).
  var TARGET = { map: 20, prod: 20, rank: 20, kerbasis: 40, peval: 40, minpoly: 30, minpolytype: 40, eig2: 15, charpoly: 30, trdet: 25, tri3: 15, rowsum: 10, sym2: 10,
    evec: 25, eigsp: 40, diag: 20, diagpd: 30, pow: 25, pown: 40, inv: 25, invpoly: 40, bezout: 40, kernlem: 50, symsplit: 25, chain: 30,
    chi3: 40, chiblock: 40, chicoef: 15, similar: 30, chred: 35, inv3: 50, ncand: 15, mult: 30, splitfield: 25 };
  function median(a) { if (!a.length) return null; var s = a.slice().sort(function (x, y) { return x - y; }), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; }
  // unseen · weak (under 70% right first try over the last 10) · learning · mastered: over the last 3 days with answers on the
  // drill, at least 3 answers, all right first try (no H), median time within the target.
  function states(rounds, dayKey) {
    var by = {}, out = {};
    IDS.forEach(function (d) { by[d] = []; });
    rounds.forEach(function (r) {
      if (!isLinalgRound(r)) return;
      var day = dayKey(r.startedAt);
      (r.questions || []).forEach(function (q) { if (q.op === 'la' && !q.skipped && by[q.drill]) by[q.drill].push({ day: day, ok: !!q.correct && !q.hinted, t: q.timeMs }); });
    });
    IDS.forEach(function (d) {
      var a = by[d];
      if (!a.length) { out[d] = 'unseen'; return; }
      var days = []; a.forEach(function (x) { if (days.indexOf(x.day) < 0) days.push(x.day); });
      var keep = days.sort().slice(-3), recent = a.filter(function (x) { return keep.indexOf(x.day) >= 0; }), med = median(recent.map(function (x) { return x.t; }).filter(function (t) { return t > 0; }));
      if (recent.length >= 3 && recent.every(function (x) { return x.ok; }) && med !== null && med <= TARGET[d] * 1000) { out[d] = 'mastered'; return; }
      var last = a.slice(-10);
      out[d] = last.filter(function (x) { return x.ok; }).length / last.length < 0.7 ? 'weak' : 'learning';
    });
    return out;
  }
  // The k drills that need work most: unseen first, then low right-first-try and slow against the target.
  function weakest(rounds, k) {
    var st = stats(rounds);
    return IDS.map(function (d) { var e = st.drill[d]; return { d: d, w: e.n ? 1 + 2 * (1 - e.acc) + (e.within === null ? 0 : 1 - e.within) : 3 }; })
      .sort(function (a, b) { return b.w - a.w || IDS.indexOf(a.d) - IDS.indexOf(b.d); }).slice(0, k).map(function (x) { return x.d; });
  }
  // The questions you missed or skipped, oldest first, that you have not answered right (first try) since: at most `limit`.
  function misses(rounds, limit) {
    var out = [], seen = {}, fixed = {}, i, j;
    for (i = rounds.length - 1; i >= 0 && out.length < limit; i--) {
      var r = rounds[i];
      if (!isLinalgRound(r)) continue;
      for (j = (r.questions || []).length - 1; j >= 0 && out.length < limit; j--) {
        var q = r.questions[j];
        if (q.op !== 'la') continue;
        var key = q.drill + '/' + q.seed + '/' + (q.step || 0);
        if (q.correct && !q.hinted) { fixed[key] = 1; continue; }
        if (q.correct || fixed[key] || seen[key]) continue;
        seen[key] = 1; out.push({ drill: q.drill, seed: q.seed, step: q.step });
      }
    }
    return out.reverse();
  }

  // ---------- stats per drill, from the saved rounds ----------

  function isLinalgRound(r) { return r.mode === 'LEARN' && !!r.settings && /^linalg-/.test(r.settings.lesson || ''); }
  // right = answered right and without the H hint; best score per length from the timed sprints only.
  function stats(rounds) {
    var out = {}, best = {}, total = { n: 0, right: 0 };
    IDS.concat(['chain']).forEach(function (d) { out[d] = { n: 0, right: 0, times: [], skipped: 0, hinted: 0, timed: 0, inTime: 0, target: TARGET[d] }; });   // chain: the exam chains' steps, not a toggle
    rounds.forEach(function (r) {
      if (!isLinalgRound(r)) return;
      (r.questions || []).forEach(function (q) {
        if (q.op !== 'la' || !out[q.drill]) return;
        var e = out[q.drill];
        if (q.skipped) { e.skipped++; return; }
        e.n++; total.n++;
        if (q.hinted) e.hinted++;
        if (q.correct && !q.hinted) { e.right++; total.right++; }
        if (q.timeMs > 0) { e.times.push(q.timeMs); e.timed++; if (q.timeMs <= TARGET[q.drill] * 1000) e.inTime++; }
      });
      if (r.settings.duration) { var d = r.settings.duration; if (best[d] === undefined || r.score > best[d]) best[d] = r.score; }
    });
    Object.keys(out).forEach(function (d) {
      var e = out[d], s = 0;
      e.times.forEach(function (x) { s += x; });
      e.acc = e.n ? e.right / e.n : null; e.avg = e.times.length ? s / e.times.length : null; e.within = e.timed ? e.inTime / e.timed : null; delete e.times;
    });
    return { drill: out, best: best, n: total.n, right: total.right };
  }

  var api = { DRILLS: DRILLS, IDS: IDS, NAME: NAME, SECTIONS: SECTIONS, TRICK: TRICK, make: make, chain: chainSteps, TARGET: TARGET, states: states, weakest: weakest, misses: misses, newSeed: newSeed, parse: parse, check: check, isRight: isRight, stats: stats, isLinalgRound: isLinalgRound,
    tools: { rank: rank, det: det, trace: trace, mul: mul, mpow: mpow, charPoly: charPoly, intRoots: intRoots, analyse: analyse, eigenOf: eigenOf, diag2: diag2, matVec: matVec, shift: shift, nullBasis: nullBasis, rat: rat, rText: rText } };
  AT.Linalg = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
