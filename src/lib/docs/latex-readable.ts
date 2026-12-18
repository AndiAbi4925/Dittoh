export interface ExtractedFormulaBlock {
  id: string;
  latex: string;
  display: boolean;
  delimiter: "$$" | "$" | "\\[...\\]" | "\\(...\\)" | "env";
}

export interface LatexSymbolBreakdown {
  command: string;
  unicode: string;
  category: "Greek" | "Operator" | "Calculus" | "Set & Logic" | "Structure" | "Function" | "Chemistry";
  meaning: string;
}

export interface FormulaCodeOutput {
  javascript: string;
  python: string;
}

interface SymbolEntry {
  unicode: string;
  english: string;
  category: LatexSymbolBreakdown["category"];
  meaning: string;
  js?: string;
  py?: string;
}

// Pure ASCII \uXXXX escapes ensure zero source-level pictographic/dash lint collisions.
const SYMBOL_TABLE: Record<string, SymbolEntry> = {
  alpha: { unicode: "\u03b1", english: "alpha", category: "Greek", meaning: "Lowercase Greek alpha (angle, learning rate, or significance level)" },
  beta: { unicode: "\u03b2", english: "beta", category: "Greek", meaning: "Lowercase Greek beta (coefficient or parameter)" },
  gamma: { unicode: "\u03b3", english: "gamma", category: "Greek", meaning: "Lowercase Greek gamma (discount factor or ratio)" },
  delta: { unicode: "\u03b4", english: "delta", category: "Greek", meaning: "Lowercase Greek delta (small change or Dirac delta)" },
  epsilon: { unicode: "\u03b5", english: "epsilon", category: "Greek", meaning: "Lowercase Greek epsilon (small error or tolerance)" },
  varepsilon: { unicode: "\u03b5", english: "epsilon", category: "Greek", meaning: "Variant epsilon (small tolerance or residual)" },
  zeta: { unicode: "\u03b6", english: "zeta", category: "Greek", meaning: "Lowercase Greek zeta (damping ratio or Riemann zeta)" },
  eta: { unicode: "\u03b7", english: "eta", category: "Greek", meaning: "Lowercase Greek eta (learning rate or efficiency)" },
  theta: { unicode: "\u03b8", english: "theta", category: "Greek", meaning: "Lowercase Greek theta (angle or model parameters)" },
  vartheta: { unicode: "\u03d1", english: "theta", category: "Greek", meaning: "Variant theta (angle or parameter)" },
  iota: { unicode: "\u03b9", english: "iota", category: "Greek", meaning: "Lowercase Greek iota" },
  kappa: { unicode: "\u03ba", english: "kappa", category: "Greek", meaning: "Lowercase Greek kappa (curvature or condition number)" },
  lambda: { unicode: "\u03bb", english: "lambda", category: "Greek", meaning: "Lowercase Greek lambda (eigenvalue, wavelength, or regularization weight)" },
  mu: { unicode: "\u03bc", english: "mu", category: "Greek", meaning: "Lowercase Greek mu (mean, friction, or micro prefix)" },
  nu: { unicode: "\u03bd", english: "nu", category: "Greek", meaning: "Lowercase Greek nu (frequency or degrees of freedom)" },
  xi: { unicode: "\u03be", english: "xi", category: "Greek", meaning: "Lowercase Greek xi (frequency variable or random term)" },
  pi: { unicode: "\u03c0", english: "pi", category: "Greek", meaning: "Ratio of circumference to diameter (approx. 3.14159)", js: "Math.PI", py: "math.pi" },
  rho: { unicode: "\u03c1", english: "rho", category: "Greek", meaning: "Lowercase Greek rho (density or correlation)" },
  sigma: { unicode: "\u03c3", english: "sigma", category: "Greek", meaning: "Lowercase Greek sigma (standard deviation or sigmoid function)" },
  tau: { unicode: "\u03c4", english: "tau", category: "Greek", meaning: "Lowercase Greek tau (time constant, torque, or 2*pi)" },
  upsilon: { unicode: "\u03c5", english: "upsilon", category: "Greek", meaning: "Lowercase Greek upsilon" },
  phi: { unicode: "\u03c6", english: "phi", category: "Greek", meaning: "Lowercase Greek phi (golden ratio, phase, or angle)" },
  varphi: { unicode: "\u03c6", english: "phi", category: "Greek", meaning: "Variant Greek phi (angle or potential)" },
  chi: { unicode: "\u03c7", english: "chi", category: "Greek", meaning: "Lowercase Greek chi (chi-squared statistic)" },
  psi: { unicode: "\u03c8", english: "psi", category: "Greek", meaning: "Lowercase Greek psi (wave function)" },
  omega: { unicode: "\u03c9", english: "omega", category: "Greek", meaning: "Lowercase Greek omega (angular frequency)" },
  Gamma: { unicode: "\u0393", english: "capital Gamma", category: "Greek", meaning: "Gamma function or capital Greek Gamma" },
  Delta: { unicode: "\u0394", english: "Delta", category: "Greek", meaning: "Finite difference or change in a quantity" },
  Theta: { unicode: "\u0398", english: "Theta", category: "Greek", meaning: "Tight asymptotic bound or parameter vector" },
  Lambda: { unicode: "\u039b", english: "Lambda", category: "Greek", meaning: "Diagonal eigenvalue matrix or cosmological constant" },
  Xi: { unicode: "\u039e", english: "Xi", category: "Greek", meaning: "Capital Greek Xi" },
  Pi: { unicode: "\u03a0", english: "Pi", category: "Greek", meaning: "Product operator or capital Greek Pi" },
  Sigma: { unicode: "\u03a3", english: "Sigma", category: "Greek", meaning: "Covariance matrix or summation capital Sigma" },
  Phi: { unicode: "\u03a6", english: "Phi", category: "Greek", meaning: "Cumulative normal distribution or magnetic flux" },
  Psi: { unicode: "\u03a8", english: "Psi", category: "Greek", meaning: "Quantum state wave function" },
  Omega: { unicode: "\u03a9", english: "Omega", category: "Greek", meaning: "Sample space, Ohms, or asymptotic lower bound" },
  hbar: { unicode: "\u210f", english: "h-bar", category: "Calculus", meaning: "Reduced Planck constant (h / 2*pi)" },
  infty: { unicode: "\u221e", english: "infinity", category: "Calculus", meaning: "Infinity (unbounded limit)", js: "Infinity", py: "math.inf" },
  pm: { unicode: "\u00b1", english: "plus or minus", category: "Operator", meaning: "Plus-minus sign (both positive and negative branches)", js: "+", py: "+" },
  mp: { unicode: "\u2213", english: "minus or plus", category: "Operator", meaning: "Minus-plus sign", js: "-", py: "-" },
  times: { unicode: "\u00d7", english: "times", category: "Operator", meaning: "Multiplication or cross product", js: "*", py: "*" },
  cdot: { unicode: "\u00b7", english: "times", category: "Operator", meaning: "Scalar multiplication or dot product", js: "*", py: "*" },
  div: { unicode: "\u00f7", english: "divided by", category: "Operator", meaning: "Division operator", js: "/", py: "/" },
  neq: { unicode: "\u2260", english: "is not equal to", category: "Operator", meaning: "Not equal comparison", js: "!==", py: "!=" },
  ne: { unicode: "\u2260", english: "is not equal to", category: "Operator", meaning: "Not equal comparison", js: "!==", py: "!=" },
  leq: { unicode: "\u2264", english: "is less than or equal to", category: "Operator", meaning: "Less than or equal to", js: "<=", py: "<=" },
  le: { unicode: "\u2264", english: "is less than or equal to", category: "Operator", meaning: "Less than or equal to", js: "<=", py: "<=" },
  geq: { unicode: "\u2265", english: "is greater than or equal to", category: "Operator", meaning: "Greater than or equal to", js: ">=", py: ">=" },
  ge: { unicode: "\u2265", english: "is greater than or equal to", category: "Operator", meaning: "Greater than or equal to", js: ">=", py: ">=" },
  approx: { unicode: "\u2248", english: "is approximately equal to", category: "Operator", meaning: "Approximately equal" },
  equiv: { unicode: "\u2261", english: "is equivalent to", category: "Operator", meaning: "Identically equal or congruent" },
  sim: { unicode: "\u223c", english: "is distributed as", category: "Operator", meaning: "Distributed as or asymptotic similarity" },
  propto: { unicode: "\u221d", english: "is proportional to", category: "Operator", meaning: "Directly proportional to" },
  top: { unicode: "\u1d40", english: "transpose", category: "Operator", meaning: "Matrix or vector transpose" },
  perp: { unicode: "\u22a5", english: "is perpendicular to", category: "Operator", meaning: "Orthogonal or perpendicular" },
  parallel: { unicode: "\u2225", english: "is parallel to", category: "Operator", meaning: "Parallel relation" },
  oplus: { unicode: "\u2295", english: "direct sum", category: "Operator", meaning: "Direct sum or XOR" },
  otimes: { unicode: "\u2297", english: "tensor product", category: "Operator", meaning: "Kronecker or tensor product" },
  circ: { unicode: "\u2218", english: "composed with", category: "Operator", meaning: "Function composition" },
  deg: { unicode: "\u00b0", english: "degrees", category: "Operator", meaning: "Degree angle unit" },
  prime: { unicode: "\u2032", english: "prime", category: "Calculus", meaning: "Derivative or transformed variable" },
  partial: { unicode: "\u2202", english: "partial derivative", category: "Calculus", meaning: "Partial derivative operator" },
  nabla: { unicode: "\u2207", english: "gradient", category: "Calculus", meaning: "Nabla / gradient, divergence, or Laplacian operator" },
  sum: { unicode: "\u2211", english: "the sum", category: "Calculus", meaning: "Summation across an index range" },
  prod: { unicode: "\u220f", english: "the product", category: "Calculus", meaning: "Iterated product across an index range" },
  int: { unicode: "\u222b", english: "the integral", category: "Calculus", meaning: "Definite or indefinite integral" },
  iint: { unicode: "\u222c", english: "the double integral", category: "Calculus", meaning: "Surface / double integral" },
  iiint: { unicode: "\u222d", english: "the triple integral", category: "Calculus", meaning: "Volume / triple integral" },
  oint: { unicode: "\u222e", english: "the contour integral", category: "Calculus", meaning: "Closed loop / contour integral" },
  lim: { unicode: "lim", english: "the limit", category: "Calculus", meaning: "Limit as a variable approaches a value" },
  in: { unicode: "\u2208", english: "in", category: "Set & Logic", meaning: "Set membership (is an element of)" },
  notin: { unicode: "\u2209", english: "not in", category: "Set & Logic", meaning: "Not an element of a set" },
  subset: { unicode: "\u2282", english: "is a subset of", category: "Set & Logic", meaning: "Strict subset" },
  subseteq: { unicode: "\u2286", english: "is a subset or equal to", category: "Set & Logic", meaning: "Subset or equal" },
  cup: { unicode: "\u222a", english: "union", category: "Set & Logic", meaning: "Set union" },
  cap: { unicode: "\u2229", english: "intersection", category: "Set & Logic", meaning: "Set intersection" },
  emptyset: { unicode: "\u2205", english: "the empty set", category: "Set & Logic", meaning: "Empty set" },
  forall: { unicode: "\u2200", english: "for all", category: "Set & Logic", meaning: "Universal quantifier (for every)" },
  exists: { unicode: "\u2203", english: "there exists", category: "Set & Logic", meaning: "Existential quantifier" },
  neg: { unicode: "\u00ac", english: "not", category: "Set & Logic", meaning: "Logical negation" },
  land: { unicode: "\u2227", english: "and", category: "Set & Logic", meaning: "Logical AND (conjunction)" },
  lor: { unicode: "\u2228", english: "or", category: "Set & Logic", meaning: "Logical OR (disjunction)" },
  implies: { unicode: "\u21d2", english: "implies", category: "Set & Logic", meaning: "Logical implication" },
  Rightarrow: { unicode: "\u21d2", english: "implies", category: "Set & Logic", meaning: "Logical implication arrow" },
  Leftarrow: { unicode: "\u21d0", english: "is implied by", category: "Set & Logic", meaning: "Reverse implication arrow" },
  iff: { unicode: "\u21d4", english: "if and only if", category: "Set & Logic", meaning: "Logical equivalence (biconditional)" },
  Leftrightarrow: { unicode: "\u21d4", english: "if and only if", category: "Set & Logic", meaning: "Biconditional arrow" },
  to: { unicode: "\u2192", english: "approaches", category: "Set & Logic", meaning: "Mapping or limit arrow" },
  rightarrow: { unicode: "\u2192", english: "maps to", category: "Set & Logic", meaning: "Right arrow (mapping or reaction yield)" },
  leftarrow: { unicode: "\u2190", english: "from", category: "Set & Logic", meaning: "Left arrow" },
  mapsto: { unicode: "\u21a6", english: "maps to", category: "Set & Logic", meaning: "Function element mapping" },
  dots: { unicode: "\u2026", english: "and so on", category: "Operator", meaning: "Horizontal ellipsis" },
  cdots: { unicode: "\u22ef", english: "and so on", category: "Operator", meaning: "Centered horizontal ellipsis" },
  ldots: { unicode: "\u2026", english: "and so on", category: "Operator", meaning: "Baseline ellipsis" },
  vdots: { unicode: "\u22ee", english: "continuing vertically", category: "Operator", meaning: "Vertical ellipsis" },
  ddots: { unicode: "\u22f1", english: "continuing diagonally", category: "Operator", meaning: "Diagonal ellipsis" },
  sin: { unicode: "sin", english: "sine of", category: "Function", meaning: "Trigonometric sine function", js: "Math.sin", py: "math.sin" },
  cos: { unicode: "cos", english: "cosine of", category: "Function", meaning: "Trigonometric cosine function", js: "Math.cos", py: "math.cos" },
  tan: { unicode: "tan", english: "tangent of", category: "Function", meaning: "Trigonometric tangent function", js: "Math.tan", py: "math.tan" },
  arcsin: { unicode: "arcsin", english: "inverse sine of", category: "Function", meaning: "Inverse sine (arcsin)", js: "Math.asin", py: "math.asin" },
  arccos: { unicode: "arccos", english: "inverse cosine of", category: "Function", meaning: "Inverse cosine (arccos)", js: "Math.acos", py: "math.acos" },
  arctan: { unicode: "arctan", english: "inverse tangent of", category: "Function", meaning: "Inverse tangent (arctan)", js: "Math.atan", py: "math.atan" },
  sinh: { unicode: "sinh", english: "hyperbolic sine of", category: "Function", meaning: "Hyperbolic sine", js: "Math.sinh", py: "math.sinh" },
  cosh: { unicode: "cosh", english: "hyperbolic cosine of", category: "Function", meaning: "Hyperbolic cosine", js: "Math.cosh", py: "math.cosh" },
  tanh: { unicode: "tanh", english: "hyperbolic tangent of", category: "Function", meaning: "Hyperbolic tangent", js: "Math.tanh", py: "math.tanh" },
  exp: { unicode: "exp", english: "e to the power of", category: "Function", meaning: "Natural exponential function e^x", js: "Math.exp", py: "math.exp" },
  ln: { unicode: "ln", english: "natural log of", category: "Function", meaning: "Natural logarithm (base e)", js: "Math.log", py: "math.log" },
  log: { unicode: "log", english: "log of", category: "Function", meaning: "Logarithm", js: "Math.log10", py: "math.log10" },
  min: { unicode: "min", english: "minimum of", category: "Function", meaning: "Minimum value", js: "Math.min", py: "min" },
  max: { unicode: "max", english: "maximum of", category: "Function", meaning: "Maximum value", js: "Math.max", py: "max" },
  det: { unicode: "det", english: "determinant of", category: "Function", meaning: "Matrix determinant" },
  arg: { unicode: "arg", english: "argument of", category: "Function", meaning: "Complex argument or argmax/argmin prefix" },
  frac: { unicode: "a/b", english: "fraction", category: "Structure", meaning: "Numerator divided by denominator" },
  sqrt: { unicode: "\u221a", english: "square root", category: "Structure", meaning: "Principal square root (or nth root)" },
  ce: { unicode: "H\u2082O", english: "chemical formula", category: "Chemistry", meaning: "mhchem chemical formula or reaction block" },
  mathbb: { unicode: "\u211d", english: "number set", category: "Set & Logic", meaning: "Blackboard bold set symbol (R, N, Z, Q, C, E)" },
  mathcal: { unicode: "\u2112", english: "calligraphic symbol", category: "Structure", meaning: "Calligraphic symbol (loss function, Lagrangian, or distribution)" },
  mathbf: { unicode: "v", english: "bold vector", category: "Structure", meaning: "Bold vector or matrix symbol" },
  operatorname: { unicode: "op", english: "named operator", category: "Function", meaning: "Custom upright mathematical operator name" },
};

const SUPERSCRIPT_MAP: Record<string, string> = {
  "0": "\u2070",
  "1": "\u00b9",
  "2": "\u00b2",
  "3": "\u00b3",
  "4": "\u2074",
  "5": "\u2075",
  "6": "\u2076",
  "7": "\u2077",
  "8": "\u2078",
  "9": "\u2079",
  "+": "\u207a",
  "-": "\u207b",
  "\u2212": "\u207b",
  "=": "\u207c",
  "(": "\u207d",
  ")": "\u207e",
  n: "\u207f",
  i: "\u2071",
  T: "\u1d40",
  t: "\u1d57",
  x: "\u02e3",
  k: "\u1d4f",
  m: "\u1d50",
  a: "\u1d43",
  b: "\u1d47",
  c: "\u1d9c",
  d: "\u1d48",
  e: "\u1d49",
  r: "\u02b3",
};

const SUBSCRIPT_MAP: Record<string, string> = {
  "0": "\u2080",
  "1": "\u2081",
  "2": "\u2082",
  "3": "\u2083",
  "4": "\u2084",
  "5": "\u2085",
  "6": "\u2086",
  "7": "\u2087",
  "8": "\u2088",
  "9": "\u2089",
  "+": "\u208a",
  "-": "\u208b",
  "\u2212": "\u208b",
  "=": "\u208c",
  "(": "\u208d",
  ")": "\u208e",
  a: "\u2090",
  e: "\u2091",
  h: "\u2095",
  i: "\u1d62",
  j: "\u2c7c",
  k: "\u2096",
  l: "\u2097",
  m: "\u2098",
  n: "\u2099",
  o: "\u2092",
  p: "\u209a",
  r: "\u1d63",
  s: "\u209b",
  t: "\u209c",
  u: "\u1d64",
  v: "\u1d65",
  x: "\u2093",
};

const BLACKBOARD_MAP: Record<string, string> = {
  R: "\u211d",
  N: "\u2115",
  Z: "\u2124",
  Q: "\u211a",
  C: "\u2102",
  E: "\ud835\udd3c",
  P: "\u2119",
};

const CALLIGRAPHIC_MAP: Record<string, string> = {
  L: "\u2112",
  N: "\ud835\udca9",
  O: "\ud835\udcaa",
  F: "\u2131",
  H: "\u210b",
  D: "\ud835\udc9f",
};

function toSuperscript(text: string): string {
  const clean = text.trim();
  if (!clean) return "";
  let out = "";
  for (const ch of clean) {
    if (ch === " ") continue;
    const mapped = SUPERSCRIPT_MAP[ch];
    if (!mapped) {
      return `^(${clean})`;
    }
    out += mapped;
  }
  return out;
}

function toSubscript(text: string): string {
  const clean = text.trim();
  if (!clean) return "";
  let out = "";
  for (const ch of clean) {
    if (ch === " ") continue;
    const mapped = SUBSCRIPT_MAP[ch];
    if (!mapped) {
      return `_(${clean})`;
    }
    out += mapped;
  }
  return out;
}

/**
 * Reads a balanced `{...}` group or single token starting at `index`.
 */
function readLatexArg(
  src: string,
  index: number
): { value: string; nextIndex: number } {
  let i = index;
  while (i < src.length && /\s/.test(src[i]!)) {
    i += 1;
  }
  if (i >= src.length) {
    return { value: "", nextIndex: i };
  }
  if (src[i] === "{") {
    let depth = 0;
    const start = i + 1;
    while (i < src.length) {
      const ch = src[i]!;
      if (ch === "\\" && i + 1 < src.length) {
        i += 2;
        continue;
      }
      if (ch === "{") depth += 1;
      else if (ch === "}") {
        depth -= 1;
        if (depth === 0) {
          return { value: src.slice(start, i), nextIndex: i + 1 };
        }
      }
      i += 1;
    }
    return { value: src.slice(start), nextIndex: src.length };
  }
  if (src[i] === "\\") {
    let j = i + 1;
    while (j < src.length && /[a-zA-Z]/.test(src[j]!)) {
      j += 1;
    }
    if (j === i + 1 && j < src.length) {
      j += 1;
    }
    return { value: src.slice(i, j), nextIndex: j };
  }
  return { value: src[i]!, nextIndex: i + 1 };
}

function readOptionalBracketArg(
  src: string,
  index: number
): { value: string | null; nextIndex: number } {
  let i = index;
  while (i < src.length && /\s/.test(src[i]!)) {
    i += 1;
  }
  if (src[i] !== "[") {
    return { value: null, nextIndex: index };
  }
  let depth = 0;
  const start = i + 1;
  while (i < src.length) {
    if (src[i] === "[") depth += 1;
    else if (src[i] === "]") {
      depth -= 1;
      if (depth === 0) {
        return { value: src.slice(start, i), nextIndex: i + 1 };
      }
    }
    i += 1;
  }
  return { value: src.slice(start), nextIndex: src.length };
}

export function stripMathDelimiters(raw: string): string {
  let s = raw.trim();
  if (!s) return "";

  if (s.startsWith("$$") && s.endsWith("$$") && s.length > 4) {
    s = s.slice(2, -2).trim();
  } else if (s.startsWith("\\[") && s.endsWith("\\]") && s.length > 4) {
    s = s.slice(2, -2).trim();
  } else if (s.startsWith("\\(") && s.endsWith("\\)") && s.length > 4) {
    s = s.slice(2, -2).trim();
  } else if (
    s.startsWith("$") &&
    s.endsWith("$") &&
    !s.startsWith("$$") &&
    s.length > 2
  ) {
    s = s.slice(1, -1).trim();
  }

  const eqEnv = s.match(
    /^\\begin\{(equation\*?|displaymath)\}([\s\S]*?)\\end\{\1\}$/
  );
  if (eqEnv?.[2]) {
    s = eqEnv[2].trim();
  }
  return s;
}

/**
 * Detects whether a pasted string looks like LaTeX math (for Home Omni-Drop).
 * Designed to avoid false positives on normal search queries, hex codes, or URLs.
 */
export function looksLikeLatex(input: string): boolean {
  const s = input.trim();
  if (!s || s.length < 3) return false;
  if (/^https?:\/\//i.test(s)) return false;
  if (/^#[0-9a-fA-F]{3,6}$/.test(s)) return false;

  if (
    (s.startsWith("$$") && s.endsWith("$$") && s.length > 4) ||
    (s.startsWith("\\[") && s.endsWith("\\]")) ||
    (s.startsWith("\\(") && s.endsWith("\\)"))
  ) {
    return true;
  }

  const strongLatexCmd =
    /\\(?:frac|dfrac|tfrac|sqrt|sum|prod|int|iint|oint|lim|begin|end|left|right|alpha|beta|gamma|delta|theta|lambda|mu|sigma|omega|pi|infty|partial|nabla|pm|times|cdot|leq|geq|neq|approx|mathbb|mathcal|mathbf|mathrm|operatorname|text|ce|hat|bar|vec|tilde|boxed|binom)\b/;

  return strongLatexCmd.test(s);
}

function formatChemicalUnicode(chem: string): string {
  const normalized = chem
    .replace(/<=>/g, " \u21cc ")
    .replace(/->\[([^\]]+)\]/g, (_m, above: string) => ` \u2192[${latexToUnicode(above)}] `)
    .replace(/->/g, " \u2192 ")
    .replace(/<-/g, " \u2190 ")
    .replace(/\^([0-9]*[+-])/g, (_m, charge: string) => toSuperscript(charge))
    .replace(/([A-Za-z)\]])(\d+)/g, (_m, elem: string, count: string) => `${elem}${toSubscript(count)}`);
  return normalized.replace(/\s+/g, " ").trim();
}

function isSimpleAtom(text: string): boolean {
  const t = text.trim();
  if (!t) return true;
  if (/^[A-Za-z0-9\u0370-\u03ff\u2070-\u209f\u00b2\u00b3\u00b9\u1d40-\u1d65._]+$/.test(t)) {
    return true;
  }
  return t.startsWith("(") && t.endsWith(")");
}

function convertLatexToUnicodeInner(input: string): string {
  const s = input.trim();
  if (!s) return "";

  let out = "";
  let i = 0;

  while (i < s.length) {
    const ch = s[i]!;

    if (ch === "%") {
      while (i < s.length && s[i] !== "\n") i += 1;
      continue;
    }

    if (ch === "{") {
      const grp = readLatexArg(s, i);
      out += convertLatexToUnicodeInner(grp.value);
      i = grp.nextIndex;
      continue;
    }

    if (ch === "^" || ch === "_") {
      const isSup = ch === "^";
      const arg = readLatexArg(s, i + 1);
      const rendered = convertLatexToUnicodeInner(arg.value);
      out += isSup ? toSuperscript(rendered) : toSubscript(rendered);
      i = arg.nextIndex;
      continue;
    }

    if (ch === "\\") {
      const next = s[i + 1];
      if (!next) {
        i += 1;
        continue;
      }
      if (next === "\\") {
        out += "\n";
        i += 2;
        continue;
      }
      if (next === "," || next === ";" || next === ":" || next === " ") {
        out += " ";
        i += 2;
        continue;
      }
      if (next === "!") {
        i += 2;
        continue;
      }
      if (next === "{" || next === "}" || next === "%" || next === "_" || next === "&" || next === "$") {
        out += next;
        i += 2;
        continue;
      }

      let j = i + 1;
      while (j < s.length && /[a-zA-Z]/.test(s[j]!)) {
        j += 1;
      }
      const cmd = s.slice(i + 1, j);
      i = j;

      if (cmd === "left" || cmd === "right" || cmd === "big" || cmd === "Big" || cmd === "bigg" || cmd === "Bigg") {
        while (i < s.length && /\s/.test(s[i]!)) i += 1;
        if (s[i] === ".") {
          i += 1;
        } else if (s[i] === "\\" && (s[i + 1] === "{" || s[i + 1] === "}")) {
          out += s[i + 1]!;
          i += 2;
        } else if (s[i] === "\\" && s.slice(i + 1, i + 7) === "langle") {
          out += "\u27e8";
          i += 7;
        } else if (s[i] === "\\" && s.slice(i + 1, i + 7) === "rangle") {
          out += "\u27e9";
          i += 7;
        } else if (s[i] === "\\" && s.slice(i + 1, i + 6) === "lvert") {
          out += "|";
          i += 6;
        } else if (s[i] === "\\" && s.slice(i + 1, i + 6) === "rvert") {
          out += "|";
          i += 6;
        } else if (s[i] === "\\" && s.slice(i + 1, i + 6) === "lVert") {
          out += "\u2016";
          i += 6;
        } else if (s[i] === "\\" && s.slice(i + 1, i + 6) === "rVert") {
          out += "\u2016";
          i += 6;
        } else if (i < s.length) {
          out += s[i]!;
          i += 1;
        }
        continue;
      }

      if (cmd === "frac" || cmd === "dfrac" || cmd === "tfrac") {
        const num = readLatexArg(s, i);
        const den = readLatexArg(s, num.nextIndex);
        i = den.nextIndex;
        const nStr = convertLatexToUnicodeInner(num.value);
        const dStr = convertLatexToUnicodeInner(den.value);
        const leftPart = isSimpleAtom(nStr) ? nStr : `(${nStr})`;
        const rightPart = isSimpleAtom(dStr) ? dStr : `(${dStr})`;
        out += `${leftPart} / ${rightPart}`;
        continue;
      }

      if (cmd === "binom" || cmd === "dbinom") {
        const nArg = readLatexArg(s, i);
        const kArg = readLatexArg(s, nArg.nextIndex);
        i = kArg.nextIndex;
        out += `C(${convertLatexToUnicodeInner(nArg.value)}, ${convertLatexToUnicodeInner(kArg.value)})`;
        continue;
      }

      if (cmd === "sqrt") {
        const opt = readOptionalBracketArg(s, i);
        const rad = readLatexArg(s, opt.nextIndex);
        i = rad.nextIndex;
        const inner = convertLatexToUnicodeInner(rad.value);
        const rootPrefix = opt.value ? `${toSuperscript(convertLatexToUnicodeInner(opt.value))}\u221a` : "\u221a";
        out += isSimpleAtom(inner) && inner.length <= 2 ? `${rootPrefix}${inner}` : `${rootPrefix}(${inner})`;
        continue;
      }

      if (cmd === "ce") {
        const arg = readLatexArg(s, i);
        i = arg.nextIndex;
        out += formatChemicalUnicode(arg.value);
        continue;
      }

      if (
        cmd === "text" ||
        cmd === "textrm" ||
        cmd === "mathrm" ||
        cmd === "mathbf" ||
        cmd === "boldsymbol" ||
        cmd === "operatorname" ||
        cmd === "boxed" ||
        cmd === "cancel"
      ) {
        const arg = readLatexArg(s, i);
        i = arg.nextIndex;
        const inner =
          cmd === "text" || cmd === "textrm"
            ? arg.value
            : convertLatexToUnicodeInner(arg.value);
        out += cmd === "boxed" ? `[ ${inner} ]` : inner;
        continue;
      }

      if (cmd === "color" || cmd === "textcolor") {
        const colorArg = readLatexArg(s, i);
        i = colorArg.nextIndex;
        if (cmd === "textcolor") {
          const textArg = readLatexArg(s, i);
          i = textArg.nextIndex;
          out += convertLatexToUnicodeInner(textArg.value);
        }
        continue;
      }

      if (cmd === "mathbb") {
        const arg = readLatexArg(s, i);
        i = arg.nextIndex;
        out += BLACKBOARD_MAP[arg.value.trim()] ?? arg.value.trim();
        continue;
      }

      if (cmd === "mathcal") {
        const arg = readLatexArg(s, i);
        i = arg.nextIndex;
        out += CALLIGRAPHIC_MAP[arg.value.trim()] ?? arg.value.trim();
        continue;
      }

      if (cmd === "hat" || cmd === "widehat") {
        const arg = readLatexArg(s, i);
        i = arg.nextIndex;
        out += `${convertLatexToUnicodeInner(arg.value)}\u0302`;
        continue;
      }

      if (cmd === "bar" || cmd === "overline") {
        const arg = readLatexArg(s, i);
        i = arg.nextIndex;
        out += `${convertLatexToUnicodeInner(arg.value)}\u0304`;
        continue;
      }

      if (cmd === "vec") {
        const arg = readLatexArg(s, i);
        i = arg.nextIndex;
        out += `${convertLatexToUnicodeInner(arg.value)}\u20d7`;
        continue;
      }

      if (cmd === "tilde" || cmd === "widetilde") {
        const arg = readLatexArg(s, i);
        i = arg.nextIndex;
        out += `${convertLatexToUnicodeInner(arg.value)}\u0303`;
        continue;
      }

      if (cmd === "dot") {
        const arg = readLatexArg(s, i);
        i = arg.nextIndex;
        out += `${convertLatexToUnicodeInner(arg.value)}\u0307`;
        continue;
      }

      if (cmd === "begin") {
        const envArg = readLatexArg(s, i);
        const envName = envArg.value.trim();
        const endToken = `\\end{${envName}}`;
        const endIdx = s.indexOf(endToken, envArg.nextIndex);
        if (endIdx !== -1) {
          const body = s.slice(envArg.nextIndex, endIdx);
          i = endIdx + endToken.length;
          const rows = body
            .split(/\\\\/)
            .map((r) => r.trim())
            .filter(Boolean);
          if (envName === "cases") {
            out +=
              "{ " +
              rows
                .map((row) =>
                  row
                    .split("&")
                    .map((cell) => convertLatexToUnicodeInner(cell))
                    .join("  ")
                )
                .join(" ; ") +
              " }";
          } else if (/matrix/.test(envName)) {
            out +=
              "[ " +
              rows
                .map((row) =>
                  "[ " +
                  row
                    .split("&")
                    .map((cell) => convertLatexToUnicodeInner(cell))
                    .join(", ") +
                  " ]"
                )
                .join("; ") +
              " ]";
          } else {
            out += rows
              .map((row) =>
                row
                  .replace(/&/g, " ")
                  .trim()
              )
              .map((row) => convertLatexToUnicodeInner(row))
              .join("\n");
          }
          continue;
        }
        i = envArg.nextIndex;
        continue;
      }

      if (cmd === "quad" || cmd === "qquad") {
        out += "  ";
        continue;
      }

      if (cmd === "displaystyle" || cmd === "textstyle" || cmd === "limits" || cmd === "nolimits") {
        continue;
      }

      const entry = SYMBOL_TABLE[cmd];
      if (entry) {
        const needsSpace =
          entry.category === "Operator" || entry.category === "Set & Logic";
        out += needsSpace ? ` ${entry.unicode} ` : entry.unicode;
      } else {
        out += cmd;
      }
      continue;
    }

    if (ch === "-") {
      const prev = out.trimEnd().slice(-1);
      const isUnary = !prev || ["=", "(", "[", ",", "+", "/", "\u2212"].includes(prev);
      out += isUnary ? "\u2212" : " \u2212 ";
      i += 1;
      continue;
    }

    if (ch === "=" || ch === "+" || ch === "<" || ch === ">") {
      out += ` ${ch} `;
      i += 1;
      continue;
    }

    if (ch === "&") {
      out += " ";
      i += 1;
      continue;
    }

    out += ch;
    i += 1;
  }

  return out
    .split("\n")
    .map((line) =>
      line
        .replace(/[ \t]{2,}/g, " ")
        .replace(/\(\s+/g, "(")
        .replace(/\s+\)/g, ")")
        .replace(/\s+,/g, ",")
        .trim()
    )
    .join("\n")
    .trim();
}

export function latexToUnicode(raw: string): string {
  const clean = stripMathDelimiters(raw);
  if (!clean) return "";
  return convertLatexToUnicodeInner(clean);
}

function speakExponent(exp: string): string {
  const t = exp.trim();
  if (t === "2") return "squared";
  if (t === "3") return "cubed";
  if (t === "transpose" || t === "T") return "transpose";
  if (t === "-1" || t === "negative 1") return "inverse";
  return `to the power of ${t}`;
}

function convertLatexToEnglishInner(input: string): string {
  const s = input.trim();
  if (!s) return "";

  const tokens: string[] = [];
  let i = 0;

  while (i < s.length) {
    const ch = s[i]!;

    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }

    if (ch === "{") {
      const grp = readLatexArg(s, i);
      const spoken = convertLatexToEnglishInner(grp.value);
      if (spoken) tokens.push(spoken);
      i = grp.nextIndex;
      continue;
    }

    if (ch === "^") {
      const arg = readLatexArg(s, i + 1);
      const spoken = convertLatexToEnglishInner(arg.value);
      if (spoken) tokens.push(speakExponent(spoken));
      i = arg.nextIndex;
      continue;
    }

    if (ch === "_") {
      const arg = readLatexArg(s, i + 1);
      const spoken = convertLatexToEnglishInner(arg.value);
      if (spoken) tokens.push(`sub ${spoken}`);
      i = arg.nextIndex;
      continue;
    }

    if (ch === "\\") {
      const next = s[i + 1];
      if (!next) {
        i += 1;
        continue;
      }
      if (next === "\\") {
        tokens.push(";");
        i += 2;
        continue;
      }
      if (next === "," || next === ";" || next === ":" || next === "!" || next === " ") {
        i += 2;
        continue;
      }

      let j = i + 1;
      while (j < s.length && /[a-zA-Z]/.test(s[j]!)) j += 1;
      const cmd = s.slice(i + 1, j);
      i = j;

      if (cmd === "left" || cmd === "right" || cmd === "big" || cmd === "Big") {
        while (i < s.length && /\s/.test(s[i]!)) i += 1;
        if (i < s.length) i += 1;
        continue;
      }

      if (cmd === "frac" || cmd === "dfrac" || cmd === "tfrac") {
        const num = readLatexArg(s, i);
        const den = readLatexArg(s, num.nextIndex);
        i = den.nextIndex;
        const nSpoken = convertLatexToEnglishInner(num.value);
        const dSpoken = convertLatexToEnglishInner(den.value);
        tokens.push(`${nSpoken} divided by ${dSpoken}`);
        continue;
      }

      if (cmd === "sqrt") {
        const opt = readOptionalBracketArg(s, i);
        const rad = readLatexArg(s, opt.nextIndex);
        i = rad.nextIndex;
        const inner = convertLatexToEnglishInner(rad.value);
        if (opt.value) {
          tokens.push(`the ${convertLatexToEnglishInner(opt.value)}th root of ${inner}`);
        } else {
          tokens.push(`the square root of ${inner}`);
        }
        continue;
      }

      if (cmd === "sum" || cmd === "prod" || cmd === "int") {
        const base =
          cmd === "sum"
            ? "the sum"
            : cmd === "prod"
              ? "the product"
              : "the integral";
        let lower = "";
        let upper = "";
        while (i < s.length && /\s/.test(s[i]!)) i += 1;
        for (let k = 0; k < 2; k += 1) {
          if (s[i] === "_") {
            const sub = readLatexArg(s, i + 1);
            lower = convertLatexToEnglishInner(sub.value);
            i = sub.nextIndex;
          } else if (s[i] === "^") {
            const sup = readLatexArg(s, i + 1);
            upper = convertLatexToEnglishInner(sup.value);
            i = sup.nextIndex;
          }
          while (i < s.length && /\s/.test(s[i]!)) i += 1;
        }
        if (lower && upper) {
          tokens.push(`${base} from ${lower} to ${upper} of`);
        } else if (lower) {
          tokens.push(`${base} over ${lower} of`);
        } else {
          tokens.push(`${base} of`);
        }
        continue;
      }

      if (cmd === "ce") {
        const arg = readLatexArg(s, i);
        i = arg.nextIndex;
        tokens.push(
          `chemical reaction ${formatChemicalUnicode(arg.value).replace(/\u2192/g, "yields")}`
        );
        continue;
      }

      if (cmd === "hat" || cmd === "widehat") {
        const arg = readLatexArg(s, i);
        i = arg.nextIndex;
        tokens.push(`${convertLatexToEnglishInner(arg.value)} hat`);
        continue;
      }

      if (cmd === "bar" || cmd === "overline") {
        const arg = readLatexArg(s, i);
        i = arg.nextIndex;
        tokens.push(`${convertLatexToEnglishInner(arg.value)} bar`);
        continue;
      }

      if (cmd === "vec") {
        const arg = readLatexArg(s, i);
        i = arg.nextIndex;
        tokens.push(`vector ${convertLatexToEnglishInner(arg.value)}`);
        continue;
      }

      if (
        cmd === "text" ||
        cmd === "textrm" ||
        cmd === "mathrm" ||
        cmd === "mathbf" ||
        cmd === "operatorname" ||
        cmd === "mathcal" ||
        cmd === "mathbb" ||
        cmd === "boxed"
      ) {
        const arg = readLatexArg(s, i);
        i = arg.nextIndex;
        tokens.push(
          cmd === "text" || cmd === "textrm"
            ? arg.value.trim()
            : convertLatexToEnglishInner(arg.value)
        );
        continue;
      }

      if (cmd === "begin") {
        const envArg = readLatexArg(s, i);
        const envName = envArg.value.trim();
        const endToken = `\\end{${envName}}`;
        const endIdx = s.indexOf(endToken, envArg.nextIndex);
        if (endIdx !== -1) {
          const body = s.slice(envArg.nextIndex, endIdx);
          i = endIdx + endToken.length;
          const rows = body
            .split(/\\\\/)
            .map((r) => r.trim())
            .filter(Boolean);
          if (envName === "cases") {
            tokens.push(
              "piecewise: " +
                rows
                  .map((r) =>
                    r
                      .split("&")
                      .map((c) => convertLatexToEnglishInner(c))
                      .join(", ")
                  )
                  .join("; or ")
            );
          } else if (/matrix/.test(envName)) {
            tokens.push(
              `a ${rows.length}-row matrix with rows: ` +
                rows
                  .map(
                    (r, idx) =>
                      `row ${idx + 1} (${r
                        .split("&")
                        .map((c) => convertLatexToEnglishInner(c))
                        .join(", ")})`
                  )
                  .join("; ")
            );
          } else {
            tokens.push(
              rows
                .map((r) => convertLatexToEnglishInner(r.replace(/&/g, " ")))
                .join("; ")
            );
          }
          continue;
        }
        i = envArg.nextIndex;
        continue;
      }

      const entry = SYMBOL_TABLE[cmd];
      if (entry) {
        tokens.push(entry.english);
      } else {
        tokens.push(cmd);
      }
      continue;
    }

    if (ch === "=") {
      tokens.push("equals");
      i += 1;
      continue;
    }
    if (ch === "+") {
      tokens.push("plus");
      i += 1;
      continue;
    }
    if (ch === "-") {
      const prev = tokens[tokens.length - 1];
      const unary =
        !prev ||
        ["equals", "plus", "minus", "from", "of", "divided by", "times"].includes(
          prev
        );
      tokens.push(unary ? "negative" : "minus");
      i += 1;
      continue;
    }
    if (ch === "<") {
      tokens.push("is less than");
      i += 1;
      continue;
    }
    if (ch === ">") {
      tokens.push("is greater than");
      i += 1;
      continue;
    }
    if (ch === "(" || ch === ")" || ch === "[" || ch === "]" || ch === ",") {
      i += 1;
      continue;
    }

    if (/[0-9.]/.test(ch)) {
      let j = i;
      while (j < s.length && /[0-9.]/.test(s[j]!)) j += 1;
      tokens.push(s.slice(i, j));
      i = j;
      continue;
    }

    if (/[a-zA-Z]/.test(ch)) {
      let j = i;
      while (j < s.length && /[a-zA-Z]/.test(s[j]!)) j += 1;
      const word = s.slice(i, j);
      if (word.length === 1) {
        tokens.push(word);
      } else if (word.length <= 3 && !/^(dx|dt|dy|if|or|and|for|max|min|exp|sin|cos|tan|log|mod)$/i.test(word)) {
        tokens.push(word.split("").join(" "));
      } else {
        tokens.push(word);
      }
      i = j;
      continue;
    }

    i += 1;
  }

  return tokens
    .join(" ")
    .replace(/\s+;/g, ";")
    .replace(/\s+,/g, ",")
    .replace(/\s{2,}/g, " ")
    .trim();
}

export function latexToPlainEnglish(raw: string): string {
  const clean = stripMathDelimiters(raw);
  if (!clean) return "";
  const sentence = convertLatexToEnglishInner(clean);
  if (!sentence) return "";
  return sentence.charAt(0).toUpperCase() + sentence.slice(1);
}

/**
 * Formats messy single-line or AI-generated LaTeX with readable indentation
 * and clean spacing.
 */
export function prettyFormatLatex(raw: string): string {
  const clean = stripMathDelimiters(raw);
  if (!clean) return "";

  let s = clean
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\\begin\{([^}]+)\}\s*/g, "\\begin{$1}\n  ")
    .replace(/\s*\\end\{([^}]+)\}/g, "\n\\end{$1}")
    .replace(/\s*\\\\\s*/g, " \\\\\n  ")
    .replace(/\s*&\s*/g, " & ")
    .replace(/\n[ \t]+\n/g, "\n")
    .trim();

  // Fix indentation inside nested environments
  const lines = s.split("\n");
  let depth = 0;
  const formatted: string[] = [];
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;
    if (/^\\end\{/.test(line)) {
      depth = Math.max(0, depth - 1);
    }
    formatted.push(`${"  ".repeat(depth)}${line}`);
    if (/^\\begin\{/.test(line) && !line.includes("\\end{")) {
      depth += 1;
    }
  }
  s = formatted.join("\n");
  return s;
}

export function wrapLatexForTarget(
  latex: string,
  target: "markdown-inline" | "markdown-block" | "notion" | "overleaf"
): string {
  const clean = prettyFormatLatex(latex);
  if (!clean) return "";
  switch (target) {
    case "markdown-inline":
      return `$${clean.replace(/\s*\n\s*/g, " ")}$`;
    case "markdown-block":
      return `$$\n${clean}\n$$`;
    case "notion":
      return clean.replace(/\s*\n\s*/g, " ");
    case "overleaf":
      return `\\begin{equation}\n  ${clean.split("\n").join("\n  ")}\n\\end{equation}`;
  }
}

function convertLatexToCodeInner(input: string, lang: "js" | "py"): string {
  const s = input.trim();
  if (!s) return "";
  const fnPrefix = lang === "js" ? "Math." : "math.";

  let out = "";
  let i = 0;
  while (i < s.length) {
    const ch = s[i]!;
    if (ch === "{") {
      const grp = readLatexArg(s, i);
      out += `(${convertLatexToCodeInner(grp.value, lang)})`;
      i = grp.nextIndex;
      continue;
    }
    if (ch === "^") {
      const arg = readLatexArg(s, i + 1);
      const inner = convertLatexToCodeInner(arg.value, lang);
      out += ` ** (${inner})`;
      i = arg.nextIndex;
      continue;
    }
    if (ch === "_") {
      const arg = readLatexArg(s, i + 1);
      const cleanSub = arg.value.replace(/[^a-zA-Z0-9]/g, "");
      out += cleanSub ? `_${cleanSub}` : "";
      i = arg.nextIndex;
      continue;
    }
    if (ch === "\\") {
      const next = s[i + 1];
      if (!next) {
        i += 1;
        continue;
      }
      if ([",", ";", ":", "!", " "].includes(next)) {
        out += " ";
        i += 2;
        continue;
      }
      let j = i + 1;
      while (j < s.length && /[a-zA-Z]/.test(s[j]!)) j += 1;
      const cmd = s.slice(i + 1, j);
      i = j;

      if (cmd === "left" || cmd === "right") {
        while (i < s.length && /\s/.test(s[i]!)) i += 1;
        if (s[i] && s[i] !== ".") {
          out += s[i]!;
          i += 1;
        }
        continue;
      }
      if (cmd === "frac" || cmd === "dfrac" || cmd === "tfrac") {
        const num = readLatexArg(s, i);
        const den = readLatexArg(s, num.nextIndex);
        i = den.nextIndex;
        out += `(${convertLatexToCodeInner(num.value, lang)}) / (${convertLatexToCodeInner(den.value, lang)})`;
        continue;
      }
      if (cmd === "sqrt") {
        const opt = readOptionalBracketArg(s, i);
        const rad = readLatexArg(s, opt.nextIndex);
        i = rad.nextIndex;
        const inner = convertLatexToCodeInner(rad.value, lang);
        out += opt.value
          ? `(${inner}) ** (1 / (${convertLatexToCodeInner(opt.value, lang)}))`
          : `${fnPrefix}sqrt(${inner})`;
        continue;
      }
      if (cmd === "operatorname" || cmd === "mathrm" || cmd === "mathbf" || cmd === "mathcal") {
        const arg = readLatexArg(s, i);
        i = arg.nextIndex;
        out += arg.value.replace(/[^a-zA-Z0-9_]/g, "");
        continue;
      }
      if (cmd === "hat" || cmd === "bar" || cmd === "vec") {
        const arg = readLatexArg(s, i);
        i = arg.nextIndex;
        out += `${convertLatexToCodeInner(arg.value, lang)}_${cmd}`;
        continue;
      }

      const entry = SYMBOL_TABLE[cmd];
      if (entry) {
        const mapped = lang === "js" ? entry.js : entry.py;
        out += mapped ? ` ${mapped} ` : ` ${cmd} `;
      } else {
        out += ` ${cmd} `;
      }
      continue;
    }

    out += ch;
    i += 1;
  }

  // Insert explicit * between adjacent number+identifier (2a -> 2 * a) and ) ( -> ) * (
  return out
    .replace(/\s{2,}/g, " ")
    .replace(/(\d)\s*([a-zA-Z(])/g, "$1 * $2")
    .replace(/\)\s*\(/g, ") * (")
    .replace(/\(\s+/g, "(")
    .replace(/\s+\)/g, ")")
    .replace(/\s+\*\*\s+/g, " ** ")
    .replace(/\s*=\s*/g, " = ")
    .trim();
}

export function latexToCode(raw: string): FormulaCodeOutput {
  const clean = stripMathDelimiters(raw);
  if (!clean) {
    return { javascript: "", python: "" };
  }
  return {
    javascript: convertLatexToCodeInner(clean, "js"),
    python: convertLatexToCodeInner(clean, "py"),
  };
}

/**
 * Reverse converter: turns human-typed AsciiMath / plain expressions such as
 * `x = (-b +- sqrt(b^2 - 4ac)) / (2a)` or `sum_(i=1)^n x_i^2 / n` into clean LaTeX.
 */
export function plainMathToLatex(input: string): string {
  let s = input.trim();
  if (!s) return "";

  // Replace common plain operators & ASCII shorthand
  s = s
    .replace(/\+-/g, "\\pm ")
    .replace(/-\+/g, "\\mp ")
    .replace(/<=>/g, "\\iff ")
    .replace(/=>/g, "\\Rightarrow ")
    .replace(/->/g, "\\to ")
    .replace(/!=/g, "\\neq ")
    .replace(/<=/g, "\\leq ")
    .replace(/>=/g, "\\geq ")
    .replace(/~=/g, "\\approx ")
    .replace(/\boo\b/g, "\\infty")
    .replace(/\binfinity\b/gi, "\\infty");

  // Greek letters as standalone words (avoid touching already-prefixed \alpha)
  const greekWords = [
    "alpha",
    "beta",
    "gamma",
    "delta",
    "epsilon",
    "theta",
    "lambda",
    "mu",
    "nu",
    "xi",
    "pi",
    "rho",
    "sigma",
    "tau",
    "phi",
    "chi",
    "psi",
    "omega",
    "Delta",
    "Sigma",
    "Omega",
    "Theta",
    "Phi",
    "Psi",
  ];
  for (const g of greekWords) {
    s = s.replace(new RegExp(`(?<![\\\\a-zA-Z])${g}(?![a-zA-Z])`, "g"), `\\${g}`);
  }

  // Known calculus & math function names (allow trailing _ or ^ such as sum_(i=1) or int_0^oo)
  s = s
    .replace(/(?<![\\a-zA-Z])sum(?![a-zA-Z])/g, "\\sum")
    .replace(/(?<![\\a-zA-Z])prod(?![a-zA-Z])/g, "\\prod")
    .replace(/(?<![\\a-zA-Z])int(?![a-zA-Z])/g, "\\int")
    .replace(/(?<![\\a-zA-Z])lim(?![a-zA-Z])/g, "\\lim")
    .replace(
      /(?<![\\a-zA-Z])(sin|cos|tan|arcsin|arccos|arctan|sinh|cosh|tanh|exp|ln|log|det|min|max)(?![a-zA-Z])/g,
      "\\$1"
    );

  // Convert sqrt(...) recursively to \sqrt{...}
  const replaceBalancedCall = (
    text: string,
    fnName: string,
    formatter: (inner: string) => string
  ): string => {
    let cur = text;
    let guard = 0;
    while (guard < 24) {
      const idx = cur.search(new RegExp(`(?<!\\\\)\\b${fnName}\\s*\\(`));
      if (idx === -1) break;
      const openIdx = cur.indexOf("(", idx);
      let depth = 0;
      let closeIdx = -1;
      for (let k = openIdx; k < cur.length; k += 1) {
        if (cur[k] === "(") depth += 1;
        else if (cur[k] === ")") {
          depth -= 1;
          if (depth === 0) {
            closeIdx = k;
            break;
          }
        }
      }
      if (closeIdx === -1) break;
      const inner = cur.slice(openIdx + 1, closeIdx);
      cur = cur.slice(0, idx) + formatter(inner) + cur.slice(closeIdx + 1);
      guard += 1;
    }
    return cur;
  };

  s = replaceBalancedCall(s, "sqrt", (inner) => `\\sqrt{${inner}}`);
  s = replaceBalancedCall(s, "abs", (inner) => `\\left|${inner}\\right|`);

  // Convert _(...) and ^(...) into _{...} and ^{...}
  const replaceGroupedScripts = (text: string): string => {
    let out = "";
    let i = 0;
    while (i < text.length) {
      if ((text[i] === "_" || text[i] === "^") && text[i + 1] === "(") {
        const marker = text[i]!;
        let depth = 0;
        let k = i + 1;
        while (k < text.length) {
          if (text[k] === "(") depth += 1;
          else if (text[k] === ")") {
            depth -= 1;
            if (depth === 0) break;
          }
          k += 1;
        }
        if (k < text.length && text[k] === ")") {
          const inner = text.slice(i + 2, k);
          out += `${marker}{${inner}}`;
          i = k + 1;
          continue;
        }
      }
      out += text[i]!;
      i += 1;
    }
    return out;
  };
  s = replaceGroupedScripts(s);

  // Convert simple parenthesized or token fractions: (A) / (B) or a/b -> \frac{A}{B}
  const convertFractions = (text: string): string => {
    let cur = text;
    let guard = 0;
    while (guard < 16) {
      const slashIdx = cur.indexOf("/");
      if (slashIdx === -1) break;

      // Walk left from slashIdx to find numerator
      let leftEnd = slashIdx - 1;
      while (leftEnd >= 0 && cur[leftEnd] === " ") leftEnd -= 1;
      if (leftEnd < 0) break;

      let leftStart = leftEnd;
      let stripLeftParens = false;
      if (cur[leftEnd] === ")") {
        let depth = 0;
        for (let k = leftEnd; k >= 0; k -= 1) {
          if (cur[k] === ")") depth += 1;
          else if (cur[k] === "(") {
            depth -= 1;
            if (depth === 0) {
              leftStart = k;
              stripLeftParens = true;
              break;
            }
          }
        }
      } else {
        while (leftStart > 0 && /[A-Za-z0-9_^{}\\]/.test(cur[leftStart - 1]!)) {
          leftStart -= 1;
        }
      }

      // Walk right from slashIdx to find denominator
      let rightStart = slashIdx + 1;
      while (rightStart < cur.length && cur[rightStart] === " ") rightStart += 1;
      if (rightStart >= cur.length) break;

      let rightEnd = rightStart;
      let stripRightParens = false;
      if (cur[rightStart] === "(") {
        let depth = 0;
        for (let k = rightStart; k < cur.length; k += 1) {
          if (cur[k] === "(") depth += 1;
          else if (cur[k] === ")") {
            depth -= 1;
            if (depth === 0) {
              rightEnd = k;
              stripRightParens = true;
              break;
            }
          }
        }
      } else {
        while (
          rightEnd + 1 < cur.length &&
          /[A-Za-z0-9_^{}\\]/.test(cur[rightEnd + 1]!)
        ) {
          rightEnd += 1;
        }
      }

      const rawNum = cur.slice(leftStart, leftEnd + 1);
      const rawDen = cur.slice(rightStart, rightEnd + 1);
      const num = stripLeftParens ? rawNum.slice(1, -1).trim() : rawNum.trim();
      const den = stripRightParens ? rawDen.slice(1, -1).trim() : rawDen.trim();

      cur =
        cur.slice(0, leftStart) +
        `\\frac{${num}}{${den}}` +
        cur.slice(rightEnd + 1);
      guard += 1;
    }
    return cur;
  };

  s = convertFractions(s);

  // Convert remaining * to \cdot
  s = s.replace(/\s*\*\s*/g, " \\cdot ");

  return s.replace(/[ \t]{2,}/g, " ").trim();
}

/**
 * Extracts all LaTeX formulas from pasted Markdown, ChatGPT/Claude notes, or TeX prose.
 * Carefully ignores plain currency figures like `$100` or `$4.99`.
 */
export function extractLatexBlocksFromText(
  text: string
): ExtractedFormulaBlock[] {
  const results: ExtractedFormulaBlock[] = [];
  const pattern =
    /\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\\\(([\s\S]+?)\\\)|\\begin\{(equation\*?|align\*?|gather\*?)\}([\s\S]+?)\\end\{\4\}|(?<!\\|\$)\$(?!\s)(?!\d+(?:[.,]\d+)?(?:\s|$))([^$\n]+?)(?<!\s)\$/g;

  let match: RegExpExecArray | null;
  let idx = 1;
  while ((match = pattern.exec(text)) !== null) {
    if (match[1]) {
      results.push({
        id: `eq-${idx}`,
        latex: match[1].trim(),
        display: true,
        delimiter: "$$",
      });
      idx += 1;
    } else if (match[2]) {
      results.push({
        id: `eq-${idx}`,
        latex: match[2].trim(),
        display: true,
        delimiter: "\\[...\\]",
      });
      idx += 1;
    } else if (match[3]) {
      results.push({
        id: `eq-${idx}`,
        latex: match[3].trim(),
        display: false,
        delimiter: "\\(...\\)",
      });
      idx += 1;
    } else if (match[4] && match[5]) {
      results.push({
        id: `eq-${idx}`,
        latex: `\\begin{${match[4]}}\n${match[5].trim()}\n\\end{${match[4]}}`,
        display: true,
        delimiter: "env",
      });
      idx += 1;
    } else if (match[6]) {
      const candidate = match[6].trim();
      if (candidate.length > 0) {
        results.push({
          id: `eq-${idx}`,
          latex: candidate,
          display: false,
          delimiter: "$",
        });
        idx += 1;
      }
    }
  }
  return results;
}

/**
 * Builds an interactive symbol & macro glossary for every recognized LaTeX command
 * used inside a formula so dense math becomes immediately understandable.
 */
export function analyzeLatexSymbols(raw: string): LatexSymbolBreakdown[] {
  const clean = stripMathDelimiters(raw);
  if (!clean) return [];

  const seen = new Set<string>();
  const breakdown: LatexSymbolBreakdown[] = [];
  const regex = /\\([a-zA-Z]+)/g;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(clean)) !== null) {
    const cmd = match[1]!;
    if (seen.has(cmd)) continue;
    const entry = SYMBOL_TABLE[cmd];
    if (!entry) continue;
    seen.add(cmd);
    breakdown.push({
      command: `\\${cmd}`,
      unicode: entry.unicode,
      category: entry.category,
      meaning: entry.meaning,
    });
  }

  return breakdown;
}
