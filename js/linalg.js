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
 * order), vec (a vector that passes q.test: any multiple of a kernel or eigenvector), yn, choice.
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
    { n: 4, title: 'Minimal polynomial', drills: ['minpoly'], trick: [
      'Take an annihilating Q (χ, or from §3): P_A divides Q, so list the monic divisors of Q.', 'Drop those missing an eigenvalue: the roots of P_A are exactly Sp(A).',
      'Test the smallest left: the first that annihilates A is P_A.', 'deg P_A = 1 ⇔ A = cI.'] },
    { n: 5, title: 'Eigenvalues', drills: ['eig2', 'trdet', 'tri3', 'rowsum', 'sym2'], trick: [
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
      'Then x = U(f)P₁(f)x + V(f)P₂(f)x, the pieces in Ker P₂(f) and Ker P₁(f).'] }
  ];
  var DRILL_NAMES = {
    map: ['Matrix of a map', 'column j = f(e_j)'], prod: ['Products', 'row × column, AB ≠ BA'],
    rank: ['Rank and kernel dimension', 'rank–nullity'], kerbasis: ['Basis of a kernel', 'free parameter = 1'],
    peval: ['Polynomial of a matrix', 'factored form, annihilating?'], minpoly: ['Minimal polynomial', 'divisors of χ'],
    eig2: ['Eigenvalues 2×2', 'tr = sum, det = product'], trdet: ['Trace and determinant', '2×2 and 3×3'], tri3: ['Triangular and block 3×3', 'read the diagonal'],
    rowsum: ['Row sums', 'rows sum to s, so s is an eigenvalue'], sym2: ['[[a, b], [b, a]]', 'a + b and a − b'],
    evec: ['Eigenvector check', 'Av = λv, or n'], eigsp: ['Eigenspaces', 'Ker(A − λI)'], diag: ['Diagonalisable?', 'yes or no over R'],
    diagpd: ['Diagonalise: P and D', 'AP = PD column by column'], pow: ['Powers', 'diagonal, A² = cA, unipotent'], pown: ['Aⁿ = aₙA + bₙI', 'solve rⁿ = aₙr + bₙ'],
    inv: ['Inverse and Cayley–Hamilton', '2×2'], invpoly: ['Inverse from a polynomial', 'A⁻¹ = −Q(A)/P(0)'],
    bezout: ['Bézout', 'evaluate at a root'], kernlem: ['Kernel lemma: split x', 'x = U P₁(f)x + V P₂(f)x'], symsplit: ['Symmetric + antisymmetric', 'τ² = Id']
  };
  var TRICK = {
    map: 'Plug e_j into f: the images are the columns. For f(v), plugging in directly is quicker than building the matrix.',
    prod: 'Row of A times column of B. A and B commute when one is a polynomial in the other (B = pA + qI).',
    rank: 'Count the independent rows: spot a row that is a multiple or a sum of others. Then dim Ker = n − rank.',
    kerbasis: 'Solve AX = 0: drop the dependent rows, set the free variable to 1, read the others.',
    peval: 'Factored form: P(A) = (A − aI)(A − bI)… . P annihilates A exactly when P_A divides P.',
    minpoly: 'Start from the eigenvalues: each appears once, then raise the exponent for each bigger Jordan block. Scalar matrix: degree 1.',
    eig2: 'Look for two numbers with sum tr and product det.', trdet: 'tr = diagonal sum; 2×2 det = ad − bc; 3×3: expand along a row or column with zeros, else Sarrus.',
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
    symsplit: 'τ² = Id, so Bézout for X − 1 and X + 1: M = ½(M + Mᵀ) + ½(M − Mᵀ).'
  };
  var DRILLS = [];
  SECTIONS.forEach(function (s) { s.drills.forEach(function (d) { DRILLS.push([d, DRILL_NAMES[d][0], DRILL_NAMES[d][1], s.n]); }); });
  var IDS = DRILLS.map(function (d) { return d[0]; });
  var NAME = {}; DRILLS.forEach(function (d) { NAME[d[0]] = d[1]; });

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

  // ---------- questions ----------

  function plainShown(g) {
    var m = g.mats.map(function (x) { return x.name + ' = ' + (x.rows[0].length === 1 ? vecText(x.rows.map(function (r) { return r[0]; })) : rowsText(x.rows)); }).join(', ');
    var p = g.prompt.replace(/\$/g, '').replace(/\\mathbb\{R\}/, 'R').replace(/\\lambda/g, 'λ').replace(/\\,/g, ' ').replace(/_\{([^}]*)\}/g, '_$1').replace(/\^\{(-?\d+)\}/g, function (_, e) { return e === '-1' ? '⁻¹' : '^' + e; }).replace(/\^n/g, 'ⁿ').replace(/-(?=\d)/g, '−');
    return (m ? m + ': ' : '') + p;
  }
  function answerPlain(g) {
    if (g.kind === 'yn') return g.answer === 'y' ? 'yes' : 'no';
    if (g.kind === 'choice') return g.choices[g.answer].text;
    if (g.kind === 'vec') return vecText(g.answer) + ' (or any multiple)';
    if (g.kind === 'rats') return g.answer.map(rText).join(' ');
    if (g.answer === 'n') return 'not an eigenvector';
    return g.answer.map(sg).join(' ');
  }

  // A question for (drill, seed): same every time. verified: the answer was recomputed by an independent route.
  function make(drill, seed) {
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
    if (q.kind === 'rats') return v.length === q.answer.length && v.every(function (x, i) { return req(x, q.answer[i]); });
    if (q.kind === 'yn' || q.kind === 'choice' || v === 'n' || q.answer === 'n') return v === q.answer;
    return same(v, q.kind === 'nums' ? sorted(q.answer) : q.answer);
  }
  function check(q, text) { var v = parse(q, text); return { ok: isRight(q, v), value: v }; }

  // ---------- stats per drill, from the saved rounds ----------

  function isLinalgRound(r) { return r.mode === 'LEARN' && !!r.settings && /^linalg-/.test(r.settings.lesson || ''); }
  // right = answered right and without the H hint; best score per length from the timed sprints only.
  function stats(rounds) {
    var out = {}, best = {}, total = { n: 0, right: 0 };
    IDS.forEach(function (d) { out[d] = { n: 0, right: 0, times: [], skipped: 0, hinted: 0 }; });
    rounds.forEach(function (r) {
      if (!isLinalgRound(r)) return;
      (r.questions || []).forEach(function (q) {
        if (q.op !== 'la' || !out[q.drill]) return;
        var e = out[q.drill];
        if (q.skipped) { e.skipped++; return; }
        e.n++; total.n++;
        if (q.hinted) e.hinted++;
        if (q.correct && !q.hinted) { e.right++; total.right++; }
        if (q.timeMs > 0) e.times.push(q.timeMs);
      });
      if (r.settings.duration) { var d = r.settings.duration; if (best[d] === undefined || r.score > best[d]) best[d] = r.score; }
    });
    IDS.forEach(function (d) {
      var e = out[d], s = 0;
      e.times.forEach(function (x) { s += x; });
      e.acc = e.n ? e.right / e.n : null; e.avg = e.times.length ? s / e.times.length : null; delete e.times;
    });
    return { drill: out, best: best, n: total.n, right: total.right };
  }

  var api = { DRILLS: DRILLS, IDS: IDS, NAME: NAME, SECTIONS: SECTIONS, TRICK: TRICK, make: make, newSeed: newSeed, parse: parse, check: check, isRight: isRight, stats: stats, isLinalgRound: isLinalgRound,
    tools: { rank: rank, det: det, trace: trace, mul: mul, mpow: mpow, charPoly: charPoly, intRoots: intRoots, analyse: analyse, eigenOf: eigenOf, diag2: diag2, matVec: matVec, shift: shift, nullBasis: nullBasis, rat: rat, rText: rText } };
  AT.Linalg = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
