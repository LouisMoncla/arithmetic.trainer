// js/decks/la2.js — Linear algebra II theory deck (midterm): the definitions, tests and theorems behind the matrix drills.
// Cards follow the sheet LA2_Foundations (11 sections) in 7 chapters. Data only; format in docs/decks.md.

AT.registerDeck({
 "id": "la2",
 "title": "Linear algebra II, theory",
 "section": "Linear algebra II",
 "idPrefix": "LA",
 "version": "2026-12-07-v1",
 "blurb": "definitions, tests and theorems of the midterm",
 "chapters": {
  "1": "Matrices, maps and products",
  "2": "Kernel, rank and rank–nullity",
  "3": "Polynomials of a matrix, minimal polynomial",
  "4": "Eigenvalues and eigenspaces",
  "5": "Diagonalisation",
  "6": "Powers and inverses",
  "7": "Kernel lemma and Bézout",
  "8": "χ_A, Cayley–Hamilton and multiplicities"
 },
 "scopes": null,
 "cards": [
  {
   "id": "LA1-column-image",
   "chapter": 1,
   "game": "statements",
   "topic": "matrix of a map",
   "prompt": "The $j$-th column of the matrix of $f$ (canonical basis) is",
   "answer": "$f(e_j)$",
   "distractors": [
    "$e_j$",
    "$f^{-1}(e_j)$",
    "$f(e_1)+\\dots+f(e_j)$"
   ],
   "explain": "Column $j$ holds the coordinates of the image of the $j$-th basis vector.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA1-product-entry",
   "chapter": 1,
   "game": "formulas",
   "topic": "products",
   "prompt": "$(AB)_{ij} =$",
   "answer": "$\\sum_k a_{ik}b_{kj}$",
   "distractors": [
    "$a_{ij}b_{ij}$",
    "$\\sum_k a_{ki}b_{jk}$",
    "$\\sum_k a_{kj}b_{ik}$"
   ],
   "explain": "Row $i$ of $A$ times column $j$ of $B$: a sum of products.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA1-noncommute",
   "chapter": 1,
   "game": "truefalse",
   "topic": "products",
   "prompt": "For square matrices, $AB = BA$ always.",
   "answer": false,
   "explain": "Matrix product is not commutative: always keep the order.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA1-transpose-product",
   "chapter": 1,
   "game": "formulas",
   "topic": "transpose",
   "prompt": "$(AB)^T =$",
   "answer": "$B^TA^T$",
   "distractors": [
    "$A^TB^T$",
    "$B^{-1}A^{-1}$",
    "$(BA)^{-1}$"
   ],
   "explain": "Transposing reverses the order, like the inverse of a product.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA1-inverse-product",
   "chapter": 1,
   "game": "formulas",
   "topic": "inverse",
   "prompt": "$(AB)^{-1} =$",
   "answer": "$B^{-1}A^{-1}$",
   "distractors": [
    "$A^{-1}B^{-1}$",
    "$B^TA^T$",
    "$A^{-1}+B^{-1}$"
   ],
   "explain": "Undo the last operation first.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA1-trace-cyclic",
   "chapter": 1,
   "game": "truefalse",
   "topic": "trace",
   "prompt": "$\\operatorname{tr}(AB) = \\operatorname{tr}(BA)$ for square $A, B$.",
   "answer": true,
   "explain": "Both equal $\\sum_{i,j}a_{ij}b_{ji}$. The trace is cyclic, even though $AB \\neq BA$ in general.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA1-commute-poly",
   "chapter": 1,
   "game": "truefalse",
   "topic": "products",
   "prompt": "If $B$ is a polynomial in $A$, then $AB = BA$.",
   "answer": true,
   "explain": "Powers of $A$ commute with each other and with $I$, so any $B = pA + qI + \\dots$ commutes with $A$.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA2-rank-nullity",
   "chapter": 2,
   "game": "formulas",
   "topic": "rank–nullity",
   "prompt": "For $A$ with $n$ columns, $\\dim\\ker A =$",
   "answer": "$n - \\operatorname{rk}A$",
   "distractors": [
    "$\\operatorname{rk}A - n$",
    "$n + \\operatorname{rk}A$",
    "$m - \\operatorname{rk}A$ ($m$ rows)"
   ],
   "explain": "Rank–nullity: $\\dim\\ker A + \\operatorname{rk}A = n$, the number of columns.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA2-invertible-kernel",
   "chapter": 2,
   "game": "statements",
   "topic": "invertibility",
   "prompt": "A square matrix $A$ is invertible iff",
   "answer": "$\\ker A = \\{0\\}$",
   "distractors": [
    "$\\operatorname{tr}A \\neq 0$",
    "$A$ is symmetric",
    "all its entries are non-zero"
   ],
   "explain": "For a square matrix, $\\ker A=\\{0\\} \\iff \\operatorname{rk}A=n \\iff A$ invertible.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA2-rank-transpose",
   "chapter": 2,
   "game": "truefalse",
   "topic": "rank",
   "prompt": "A matrix and its transpose have the same rank.",
   "answer": true,
   "explain": "The number of independent rows equals the number of independent columns.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA2-rank-product",
   "chapter": 2,
   "game": "statements",
   "topic": "rank",
   "prompt": "$\\operatorname{rk}(AB) \\le$",
   "answer": "$\\min(\\operatorname{rk}A,\\ \\operatorname{rk}B)$",
   "distractors": [
    "$\\operatorname{rk}A + \\operatorname{rk}B$",
    "$\\operatorname{rk}A \\cdot \\operatorname{rk}B$",
    "$\\max(\\operatorname{rk}A,\\ \\operatorname{rk}B)$"
   ],
   "explain": "The image of $AB$ lies in the image of $A$, and $AB$ factors through $B$.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA2-kernel-basis",
   "chapter": 2,
   "game": "tool",
   "topic": "basis of a kernel",
   "prompt": "To get a basis of $\\ker A$:",
   "answer": "solve $AX=0$, express the variables with $\\dim\\ker A$ free parameters, set each parameter to 1 in turn",
   "distractors": [
    "row-reduce and keep the pivot columns",
    "compute the eigenvalues of $A$",
    "invert $A$ and read its columns"
   ],
   "explain": "Each free parameter set to 1 (the others 0) gives one basis vector of the kernel.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA2-rank-zero-row",
   "chapter": 2,
   "game": "compute",
   "topic": "rank",
   "prompt": "A $3\\times3$ matrix has rows $(1,2,3)$, $(0,1,2)$ and $(0,0,0)$. Its rank is",
   "answer": 2,
   "explain": "A zero row is dropped; the two other rows are independent.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA2-rank-j",
   "chapter": 2,
   "game": "compute",
   "topic": "kernel dimension",
   "prompt": "The all-ones $3\\times3$ matrix $J$ has $\\dim\\ker J =$",
   "answer": 2,
   "explain": "All rows are equal, so $\\operatorname{rk}J = 1$ and $\\dim\\ker J = 3-1$.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA2-injective",
   "chapter": 2,
   "game": "statements",
   "topic": "kernel",
   "prompt": "A linear map $f$ is injective iff",
   "answer": "$\\ker f = \\{0\\}$",
   "distractors": [
    "$\\operatorname{Im}f$ is the whole target space",
    "$\\dim E = \\dim F$",
    "$f$ has an eigenvalue"
   ],
   "explain": "$f(x)=f(y) \\iff x-y\\in\\ker f$.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA3-constant-term",
   "chapter": 3,
   "game": "statements",
   "topic": "P(A)",
   "prompt": "For $P = a_0 + a_1X + a_2X^2$, $P(A) =$",
   "answer": "$a_0I + a_1A + a_2A^2$",
   "distractors": [
    "$a_0 + a_1A + a_2A^2$ (a number plus matrices)",
    "$P(\\operatorname{tr}A)\\,I$",
    "$(a_0+a_1+a_2)A$"
   ],
   "explain": "The constant term becomes $a_0I$, never just $a_0$.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA3-factored-form",
   "chapter": 3,
   "game": "formulas",
   "topic": "P(A)",
   "prompt": "$(X-a)(X-b)$ evaluated at $A$ is",
   "answer": "$(A-aI)(A-bI)$",
   "distractors": [
    "$(A-a)(A-b)$",
    "$A^2 - ab$",
    "$(A-aI)+(A-bI)$"
   ],
   "explain": "Factored form is faster: multiply the factors $A-\\lambda I$.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA3-minpoly-def",
   "chapter": 3,
   "game": "statements",
   "topic": "minimal polynomial",
   "prompt": "The minimal polynomial $P_A$ is",
   "answer": "the monic polynomial of least degree with $P_A(A)=0$",
   "distractors": [
    "the characteristic polynomial",
    "the polynomial of degree $n$ with $P(A)=0$",
    "any polynomial with $P(A)=0$"
   ],
   "explain": "Every annihilating polynomial is a multiple of $P_A$.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA3-minpoly-divides",
   "chapter": 3,
   "game": "truefalse",
   "topic": "minimal polynomial",
   "prompt": "$P_A$ divides $\\chi_A$.",
   "answer": true,
   "explain": "Cayley–Hamilton: $\\chi_A(A)=0$, and $P_A$ divides every annihilating polynomial.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA3-minpoly-roots",
   "chapter": 3,
   "game": "truefalse",
   "topic": "minimal polynomial",
   "prompt": "$P_A$ and $\\chi_A$ have the same roots.",
   "answer": true,
   "explain": "The roots of $P_A$ are exactly the eigenvalues, only their multiplicities can differ.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA3-deg-one",
   "chapter": 3,
   "game": "statements",
   "topic": "minimal polynomial",
   "prompt": "$\\deg P_A = 1$ iff",
   "answer": "$A = cI$ for a scalar $c$",
   "distractors": [
    "$A$ is diagonal",
    "$A$ is invertible",
    "$\\operatorname{tr}A = 0$"
   ],
   "explain": "$P_A = X - c$ means $A - cI = 0$. A non-scalar matrix has $\\deg P_A\\ge 2$.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA3-minpoly-method",
   "chapter": 3,
   "game": "tool",
   "topic": "minimal polynomial",
   "prompt": "Given an annihilating $Q$, to find $P_A$:",
   "answer": "list the monic divisors of $Q$, discard those missing an eigenvalue, test the smallest: the first that annihilates $A$ is $P_A$",
   "distractors": [
    "compute $\\det(XI-A)$ and stop",
    "take $Q$ itself",
    "take the product of $(X-\\lambda)$ over the distinct eigenvalues"
   ],
   "explain": "$P_A \\mid Q$, and the roots of $P_A$ are exactly $\\operatorname{Sp}(A)$.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA3-minpoly-jordan",
   "chapter": 3,
   "game": "compute",
   "topic": "minimal polynomial",
   "prompt": "A $2\\times2$ matrix $A = I + N$ has $N\\neq0$ and $N^2=0$. The degree of $P_A$ is",
   "answer": 2,
   "explain": "$A$ is not scalar, so $\\deg P_A\\ge2$; $(A-I)^2=N^2=0$ gives $P_A=(X-1)^2$.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA3-cayley-hamilton",
   "chapter": 3,
   "game": "statements",
   "topic": "Cayley–Hamilton",
   "prompt": "Cayley–Hamilton says",
   "answer": "$\\chi_A(A) = 0$",
   "distractors": [
    "$P_A = \\chi_A$",
    "$\\det A = \\operatorname{tr}A$",
    "$\\chi_A(A) = I$"
   ],
   "explain": "For $2\\times2$: $A^2 = \\operatorname{tr}(A)A - \\det(A)I$.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA4-eigenvalues-roots",
   "chapter": 4,
   "game": "statements",
   "topic": "eigenvalues",
   "prompt": "The eigenvalues of $A$ are",
   "answer": "the roots of $\\chi_A$ (equivalently of $P_A$)",
   "distractors": [
    "the diagonal entries of $A$",
    "the roots of $\\det A$",
    "the entries of $\\ker A$"
   ],
   "explain": "$\\lambda$ is an eigenvalue iff $\\det(\\lambda I - A) = 0$.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA4-chi-2x2",
   "chapter": 4,
   "game": "formulas",
   "topic": "characteristic polynomial",
   "prompt": "For a $2\\times2$ matrix, $\\chi_A =$",
   "answer": "$X^2 - \\operatorname{tr}(A)X + \\det A$",
   "distractors": [
    "$X^2 + \\operatorname{tr}(A)X + \\det A$",
    "$X^2 - \\det(A)X + \\operatorname{tr}A$",
    "$X^2 - \\operatorname{tr}(A)X - \\det A$"
   ],
   "explain": "Guess the roots from their sum ($\\operatorname{tr}$) and product ($\\det$).",
   "source": "LA2 foundations"
  },
  {
   "id": "LA4-triangular-spectrum",
   "chapter": 4,
   "game": "statements",
   "topic": "eigenvalues",
   "prompt": "The eigenvalues of a triangular matrix are",
   "answer": "its diagonal entries",
   "distractors": [
    "its off-diagonal entries",
    "the roots of its trace",
    "always $0$ and the trace"
   ],
   "explain": "$\\det(XI-A)$ is a product of the $X - a_{ii}$.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA4-sum-eigenvalues",
   "chapter": 4,
   "game": "formulas",
   "topic": "trace",
   "prompt": "$\\lambda_1+\\dots+\\lambda_n =$ (with multiplicity)",
   "answer": "$\\operatorname{tr}A$",
   "distractors": [
    "$\\det A$",
    "$\\operatorname{rk}A$",
    "$\\sum_{i,j}a_{ij}$"
   ],
   "explain": "The trace is the sum of the eigenvalues: a free check on your roots.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA4-product-eigenvalues",
   "chapter": 4,
   "game": "formulas",
   "topic": "determinant",
   "prompt": "$\\lambda_1\\cdots\\lambda_n =$ (with multiplicity)",
   "answer": "$\\det A$",
   "distractors": [
    "$\\operatorname{tr}A$",
    "$\\operatorname{rk}A$",
    "$n!$"
   ],
   "explain": "The determinant is the product of the eigenvalues.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA4-rowsum",
   "chapter": 4,
   "game": "statements",
   "topic": "row-sum trick",
   "prompt": "If every row of $A$ sums to $s$, then",
   "answer": "$s$ is an eigenvalue, with eigenvector $(1,\\dots,1)$",
   "distractors": [
    "$s=\\operatorname{tr}A$",
    "$s$ is the only eigenvalue",
    "$\\det A = s$"
   ],
   "explain": "$A(1,\\dots,1)$ is the vector of row sums.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA4-eigenspace-def",
   "chapter": 4,
   "game": "statements",
   "topic": "eigenspaces",
   "prompt": "$E_\\lambda$ is",
   "answer": "$\\ker(A-\\lambda I)$",
   "distractors": [
    "$\\ker(A+\\lambda I)$",
    "$\\operatorname{Im}(A-\\lambda I)$",
    "$\\ker A - \\lambda$"
   ],
   "explain": "Subtract $\\lambda$ on the diagonal only, then solve the system.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA4-dim-bound",
   "chapter": 4,
   "game": "statements",
   "topic": "eigenspaces",
   "prompt": "For an eigenvalue $\\lambda$, $1\\le\\dim E_\\lambda\\le$",
   "answer": "the multiplicity of $\\lambda$ in $\\chi_A$",
   "distractors": [
    "$n$, and nothing finer",
    "the degree of $P_A$",
    "$\\operatorname{tr}A$"
   ],
   "explain": "The geometric multiplicity never exceeds the algebraic one.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA4-eigen-nonzero",
   "chapter": 4,
   "game": "truefalse",
   "topic": "eigenspaces",
   "prompt": "$\\lambda$ is an eigenvalue iff $E_\\lambda \\neq \\{0\\}$.",
   "answer": true,
   "explain": "$E_\\lambda\\ne\\{0\\}$ means a non-zero vector with $Av=\\lambda v$.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA4-sym2-largest",
   "chapter": 4,
   "game": "compute",
   "topic": "eigenvalues",
   "prompt": "The $2\\times2$ matrix with rows $(5,2)$ and $(2,5)$ has largest eigenvalue",
   "answer": 7,
   "explain": "Eigenvectors $(1,1)$ and $(1,-1)$: $a+b=7$ and $a-b=3$.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA5-distinct-shortcut",
   "chapter": 5,
   "game": "truefalse",
   "topic": "diagonalisable",
   "prompt": "$n$ distinct eigenvalues in dimension $n$ imply $A$ is diagonalisable.",
   "answer": true,
   "explain": "One independent eigenvector per eigenvalue gives a basis.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA5-test-a",
   "chapter": 5,
   "game": "statements",
   "topic": "diagonalisable",
   "prompt": "Test A: $A$ is diagonalisable iff",
   "answer": "$P_A$ is a product of distinct factors $(X-\\lambda)$",
   "distractors": [
    "$\\chi_A$ has no repeated root",
    "$A$ is invertible",
    "all eigenvalues are real"
   ],
   "explain": "No repeated root of $\\chi_A$ is sufficient, not necessary: a scalar matrix has a repeated root.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA5-test-b",
   "chapter": 5,
   "game": "statements",
   "topic": "diagonalisable",
   "prompt": "Test B: $A$ is diagonalisable iff",
   "answer": "$\\sum_\\lambda \\dim E_\\lambda = n$",
   "distractors": [
    "$\\dim E_\\lambda = 1$ for every $\\lambda$",
    "$\\sum_\\lambda\\dim E_\\lambda = \\deg P_A$",
    "$\\operatorname{rk}A = n$"
   ],
   "explain": "The eigenspaces must fill the space.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA5-non-real-roots",
   "chapter": 5,
   "game": "truefalse",
   "topic": "diagonalisable",
   "prompt": "If $\\chi_A$ has non-real roots, $A$ is not diagonalisable over $\\mathbb{R}$.",
   "answer": true,
   "explain": "An eigenvalue of a real diagonalisation would be real.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA5-jordan-block",
   "chapter": 5,
   "game": "truefalse",
   "topic": "diagonalisable",
   "prompt": "The $2\\times2$ matrix with rows $(1,1)$ and $(0,1)$ is diagonalisable over $\\mathbb{R}$.",
   "answer": false,
   "explain": "$P_A=(X-1)^2$ has a repeated factor, and $\\dim E_1 = 1 < 2$.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA5-p-columns",
   "chapter": 5,
   "game": "statements",
   "topic": "P and D",
   "prompt": "In $P^{-1}AP = D$, the columns of $P$ are",
   "answer": "eigenvectors of $A$, in the same order as the eigenvalues on the diagonal of $D$",
   "distractors": [
    "the rows of $A$",
    "the eigenvalues of $A$",
    "eigenvectors of $A^T$"
   ],
   "explain": "Swap two eigenvalues in $D$ and you must swap the columns of $P$.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA5-ap-pd",
   "chapter": 5,
   "game": "tool",
   "topic": "P and D",
   "prompt": "To check $P^{-1}AP = D$ without computing $P^{-1}$:",
   "answer": "check $AP = PD$ column by column: $Ap_j = \\lambda_jp_j$",
   "distractors": [
    "compute $\\det P$",
    "check $P^TP = I$",
    "compare the traces only"
   ],
   "explain": "$P^{-1}AP=D \\iff AP = PD$.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA5-rotation-complex",
   "chapter": 5,
   "game": "truefalse",
   "topic": "diagonalisable",
   "prompt": "The rotation matrix with rows $(0,-1)$ and $(1,0)$ is diagonalisable over $\\mathbb{C}$.",
   "answer": true,
   "explain": "$\\chi=X^2+1$ has the distinct roots $\\pm i$.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA5-sum-dims",
   "chapter": 5,
   "game": "compute",
   "topic": "diagonalisable",
   "prompt": "The $3\\times3$ matrix with rows $(3,1,0)$, $(0,3,0)$, $(0,0,1)$ has $\\sum_\\lambda\\dim E_\\lambda =$",
   "answer": 2,
   "explain": "$\\dim E_3 = 1$ and $\\dim E_1 = 1$: the total is $2 < 3$, so it is not diagonalisable.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA6-pdp-power",
   "chapter": 6,
   "game": "formulas",
   "topic": "powers",
   "prompt": "If $A = PDP^{-1}$, then $A^n =$",
   "answer": "$PD^nP^{-1}$",
   "distractors": [
    "$P^nD^nP^{-n}$",
    "$D^n$",
    "$P^{-1}D^nP$"
   ],
   "explain": "The inner $P^{-1}P$ cancel.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA6-an-bn",
   "chapter": 6,
   "game": "tool",
   "topic": "powers",
   "prompt": "For a $2\\times2$ matrix with distinct eigenvalues $r, s$, to get $A^n$:",
   "answer": "write $A^n = a_nA + b_nI$ with $r^n = a_nr+b_n$ and $s^n = a_ns+b_n$",
   "distractors": [
    "take $\\operatorname{tr}(A)^n$ times $A$",
    "raise each entry to the power $n$",
    "multiply $A$ by $n$"
   ],
   "explain": "It is the remainder of $X^n$ divided by $P_A$.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA6-a2-ca",
   "chapter": 6,
   "game": "statements",
   "topic": "powers",
   "prompt": "If $A^2 = cA$, then for $n\\ge1$, $A^n =$",
   "answer": "$c^{n-1}A$",
   "distractors": [
    "$c^nA$",
    "$nc\\,A$",
    "$A + (n-1)cI$"
   ],
   "explain": "By induction: $A^{n+1} = A\\cdot c^{n-1}A = c^{n-1}cA$.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA6-j-square",
   "chapter": 6,
   "game": "compute",
   "topic": "powers",
   "prompt": "For the all-ones $3\\times3$ matrix, $J^2 = cJ$ with $c =$",
   "answer": 3,
   "explain": "$J^2$ has every entry equal to $3$.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA6-unipotent-power",
   "chapter": 6,
   "game": "statements",
   "topic": "powers",
   "prompt": "For the $2\\times2$ matrix with rows $(1,1)$ and $(0,1)$, the top-right entry of $A^n$ is",
   "answer": "$n$",
   "distractors": [
    "$1$",
    "$2^n$",
    "$n^2$"
   ],
   "explain": "$A^n$ has rows $(1, n)$ and $(0, 1)$, by induction.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA6-inverse-from-poly",
   "chapter": 6,
   "game": "statements",
   "topic": "inverse",
   "prompt": "If $P(A)=0$ with $P(0)\\neq0$, write $P = P(0) + XQ$. Then $A^{-1} =$",
   "answer": "$-\\dfrac{1}{P(0)}\\,Q(A)$",
   "distractors": [
    "$P(A)$",
    "$-P(0)\\,Q(A)$",
    "$Q(A)/P(0)$"
   ],
   "explain": "Move the constant: $A\\,Q(A) = -P(0)I$.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA6-not-invertible",
   "chapter": 6,
   "game": "truefalse",
   "topic": "inverse",
   "prompt": "If $P_A(0)=0$ then $A$ is not invertible.",
   "answer": true,
   "explain": "Then $0$ is a root of $P_A$, hence an eigenvalue.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA6-inverse-2x2",
   "chapter": 6,
   "game": "compute",
   "topic": "inverse",
   "prompt": "$A$ has rows $(2,1)$ and $(1,2)$ and $A^2-4A+3I=0$, so $A^{-1}=\\tfrac13(4I-A)$. Then $3\\,(A^{-1})_{11} =$",
   "answer": 2,
   "explain": "$(4I-A)_{11} = 4-2 = 2$.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA7-kernel-lemma",
   "chapter": 7,
   "game": "statements",
   "topic": "kernel lemma",
   "prompt": "If $P = P_1P_2$ with $P_1, P_2$ coprime and $P(f) = 0$, then",
   "answer": "$E$ is the direct sum of $\\ker P_1(f)$ and $\\ker P_2(f)$",
   "distractors": [
    "$E = \\ker P_1(f) \\cap \\ker P_2(f)$",
    "$\\ker P_1(f) = \\ker P_2(f)$",
    "$E = \\operatorname{Im}P_1(f)$"
   ],
   "explain": "The two kernels are supplementary.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA7-stable",
   "chapter": 7,
   "game": "truefalse",
   "topic": "kernel lemma",
   "prompt": "Each $\\ker P_i(f)$ is stable by $f$.",
   "answer": true,
   "explain": "$P_i(f)$ commutes with $f$.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA7-bezout-def",
   "chapter": 7,
   "game": "statements",
   "topic": "Bézout",
   "prompt": "For coprime $P_1$ and $P_2$, Bézout gives",
   "answer": "polynomials $U, V$ with $UP_1 + VP_2 = 1$",
   "distractors": [
    "$P_1 = UP_2$",
    "$U, V$ with $UP_2 = VP_1$",
    "$\\gcd(P_1,P_2) = 0$"
   ],
   "explain": "Coprime means the gcd is $1$.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA7-bezout-const",
   "chapter": 7,
   "game": "compute",
   "topic": "Bézout",
   "prompt": "$U(X-1)+V(X-3) = 1$ with $U, V$ constants: $U =$",
   "answer": 0.5,
   "explain": "At $X=3$: $2U = 1$. Then at $X=1$: $-2V = 1$, so $V = -\\tfrac12$.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA7-split-x",
   "chapter": 7,
   "game": "statements",
   "topic": "kernel lemma",
   "prompt": "With $UP_1+VP_2=1$, every $x$ is",
   "answer": "$U(f)P_1(f)x + V(f)P_2(f)x$, the first piece in $\\ker P_2(f)$",
   "distractors": [
    "$U(f)P_1(f)x + V(f)P_2(f)x$, the first piece in $\\ker P_1(f)$",
    "$P_1(f)x + P_2(f)x$",
    "$U(f)x + V(f)x$"
   ],
   "explain": "$P_2(f)\\,U(f)P_1(f)x = U(f)P(f)x = 0$.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA7-bezout-trick",
   "chapter": 7,
   "game": "tool",
   "topic": "Bézout",
   "prompt": "To find Bézout coefficients quickly:",
   "answer": "try constants: evaluate at a root of $P_2$ to get $U$, at a root of $P_1$ to get $V$",
   "distractors": [
    "run the Euclid algorithm every time",
    "expand and solve a $4\\times4$ system",
    "take $U=P_2$ and $V=P_1$"
   ],
   "explain": "At a root $b$ of $P_2$: $U(b)P_1(b) = 1$.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA7-projector",
   "chapter": 7,
   "game": "truefalse",
   "topic": "kernel lemma",
   "prompt": "If $p^2 = p$, then $E$ is the direct sum of $\\ker p$ and $\\ker(p - \\text{Id})$.",
   "answer": true,
   "explain": "$x = p(x) + (x - p(x))$ with $p(x)\\in\\ker(p-\\text{Id})$ and $x-p(x)\\in\\ker p$.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA7-sym-part",
   "chapter": 7,
   "game": "compute",
   "topic": "kernel lemma",
   "prompt": "$\\tau(M) = M^T$ has $\\tau^2 = \\text{Id}$. The symmetric part $\\tfrac12(M+M^T)$ of the matrix with rows $(1,2)$ and $(0,3)$ has off-diagonal entry",
   "answer": 1,
   "explain": "$\\tfrac12(2+0) = 1$: Bézout for $X-1$ and $X+1$.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA8-forbidden-det",
   "chapter": 8,
   "game": "truefalse",
   "topic": "Cayley–Hamilton",
   "prompt": "\"$\\chi_A(A) = \\det(AI - A) = 0$\" is a valid way to prove Cayley–Hamilton.",
   "answer": false,
   "explain": "The variable of $\\det$ is a number: substituting $A$ for $X$ inside the determinant is not the same as evaluating the polynomial at $A$.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA8-chi-block",
   "chapter": 8,
   "game": "statements",
   "topic": "characteristic polynomial",
   "prompt": "For a block-diagonal or block-triangular matrix, $\\chi_A$ is",
   "answer": "the product of the $\\chi$ of the diagonal blocks",
   "distractors": [
    "the sum of the $\\chi$ of the diagonal blocks",
    "the $\\chi$ of the largest block",
    "the determinant of the off-diagonal block"
   ],
   "explain": "$\\det(XI - A)$ of a block-triangular matrix is the product of the determinants of its diagonal blocks.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA8-chi-zero",
   "chapter": 8,
   "game": "formulas",
   "topic": "characteristic polynomial",
   "prompt": "$\\chi_A(0) =$ (for an $n\\times n$ matrix)",
   "answer": "$(-1)^n\\det A$",
   "distractors": [
    "$\\det A$",
    "$\\operatorname{tr}A$",
    "$(-1)^n\\operatorname{tr}A$"
   ],
   "explain": "$\\chi_A(0) = \\det(-A) = (-1)^n\\det A$.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA8-chi-coefficient",
   "chapter": 8,
   "game": "formulas",
   "topic": "characteristic polynomial",
   "prompt": "The coefficient of $X^{n-1}$ in $\\chi_A$ is",
   "answer": "$-\\operatorname{tr}A$",
   "distractors": [
    "$\\operatorname{tr}A$",
    "$\\det A$",
    "$(-1)^n\\det A$"
   ],
   "explain": "It is minus the sum of the roots.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA8-similar-chi",
   "chapter": 8,
   "game": "truefalse",
   "topic": "similar matrices",
   "prompt": "Similar matrices have the same characteristic polynomial.",
   "answer": true,
   "explain": "$\\det(XI - P^{-1}AP) = \\det(P^{-1}(XI-A)P) = \\det(XI - A)$.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA8-similar-converse",
   "chapter": 8,
   "game": "truefalse",
   "topic": "similar matrices",
   "prompt": "Two matrices with the same characteristic polynomial are similar.",
   "answer": false,
   "explain": "$I_2$ and the $2\\times2$ matrix with rows $(1,1)$ and $(0,1)$ both have $\\chi=(X-1)^2$, but $P^{-1}I_2P = I_2$ for every $P$.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA8-deg-pa-bound",
   "chapter": 8,
   "game": "statements",
   "topic": "Cayley–Hamilton",
   "prompt": "Cayley–Hamilton gives $\\deg P_A \\le$",
   "answer": "$n$",
   "distractors": [
    "$n-1$",
    "$\\operatorname{rk}A$",
    "the number of distinct eigenvalues"
   ],
   "explain": "$P_A$ divides $\\chi_A$, which has degree $n$.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA8-candidates",
   "chapter": 8,
   "game": "tool",
   "topic": "minimal polynomial",
   "prompt": "The candidates for $P_A$ are",
   "answer": "the divisors of $\\chi_A$ that contain every eigenvalue at least once",
   "distractors": [
    "all divisors of $\\chi_A$",
    "the divisors of $\\chi_A$ with no repeated factor",
    "the powers of $\\chi_A$"
   ],
   "explain": "Test them from the smallest: the first that annihilates $A$ is $P_A$.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA8-reduce-power",
   "chapter": 8,
   "game": "tool",
   "topic": "Cayley–Hamilton",
   "prompt": "To compute $A^5$ for a $2\\times2$ matrix whose eigenvalues are irrational:",
   "answer": "reduce with $A^2 = \\operatorname{tr}(A)A - \\det(A)I$ at each step, down to $aA + bI$",
   "distractors": [
    "diagonalise over $\\mathbb{Q}$",
    "raise each entry to the 5th power",
    "use $A^5 = 5A$"
   ],
   "explain": "No eigenvalue is needed: $a\\prime = \\operatorname{tr}(A)a + b$ and $b\\prime = -\\det(A)a$ at each multiplication by $A$.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA8-multiplicity-bound",
   "chapter": 8,
   "game": "statements",
   "topic": "multiplicities",
   "prompt": "A simple root ($m_\\lambda = 1$) of $\\chi_A$ always has",
   "answer": "$g_\\lambda = 1$",
   "distractors": [
    "$g_\\lambda = 0$",
    "$g_\\lambda = 2$",
    "$g_\\lambda$ equal to the dimension of the space"
   ],
   "explain": "$1\\le g_\\lambda\\le m_\\lambda$, so a simple root is automatically fine.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA8-criterion-split",
   "chapter": 8,
   "game": "statements",
   "topic": "multiplicities",
   "prompt": "$A$ is diagonalisable iff",
   "answer": "$\\chi_A$ is split over the field and $g_\\lambda = m_\\lambda$ for every multiple root",
   "distractors": [
    "$\\chi_A$ has only real roots",
    "$g_\\lambda = 1$ for every eigenvalue",
    "$\\det A\\neq0$"
   ],
   "explain": "Real roots are not enough: the rank test on the multiple roots is what decides.",
   "source": "LA2 foundations"
  },
  {
   "id": "LA8-x2-plus-1",
   "chapter": 8,
   "game": "truefalse",
   "topic": "multiplicities",
   "prompt": "If $\\chi_A = (X^2+1)(X-2)$, then $A$ is diagonalisable over $\\mathbb{C}$ but not over $\\mathbb{R}$.",
   "answer": true,
   "explain": "Over $\\mathbb{R}$ the factor $X^2+1$ has no root, so $\\chi_A$ is not split; over $\\mathbb{C}$ the three roots $\\pm i$ and $2$ are distinct.",
   "source": "LA2 foundations"
  }
 ]
});
