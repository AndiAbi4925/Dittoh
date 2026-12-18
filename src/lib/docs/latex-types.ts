export type FormulaInputMode = "latex" | "plain" | "markdown-batch";

export type FormulaThemeId =
  | "paper"
  | "dark-studio"
  | "chalkboard"
  | "transparent"
  | "blueprint"
  | "op1-slide"
  | "warm-ink"
  | "high-contrast";

export type FormulaAspect = "auto" | "16:9" | "1:1" | "4:3";

export interface FormulaThemeSpec {
  id: FormulaThemeId;
  label: string;
  tag: string;
  channel: "orange" | "blue" | "green" | "ochre";
  background: string;
  foreground: string;
  muted: string;
  border: string;
  accent: string;
  gridColor: string;
  isTransparent?: boolean;
  isDark?: boolean;
}

export interface FormulaConfig {
  latex: string;
  title: string;
  equationNumber: string;
  displayMode: boolean;
  theme: FormulaThemeId;
  aspect: FormulaAspect;
  scalePct: number;
  paddingPx: number;
  borderRadiusPx: number;
  strokeBoostPct: number;
  accentBar: boolean;
  showGrid: boolean;
}

export interface FormulaStarterPreset {
  id: string;
  label: string;
  category: string;
  title: string;
  equationNumber: string;
  latex: string;
  plainHint: string;
}

export const FORMULA_THEMES: readonly FormulaThemeSpec[] = [
  {
    id: "paper",
    label: "Warm Paper",
    tag: "DOC",
    channel: "blue",
    background: "#fcfbf8",
    foreground: "#18191b",
    muted: "#575651",
    border: "#d8d6cf",
    accent: "#2563eb",
    gridColor: "rgba(24, 25, 27, 0.06)",
  },
  {
    id: "dark-studio",
    label: "Dark Field",
    tag: "DRK",
    channel: "orange",
    background: "#18191b",
    foreground: "#f4f3ef",
    muted: "#a5a39b",
    border: "#34363a",
    accent: "#ff5722",
    gridColor: "rgba(244, 243, 239, 0.07)",
    isDark: true,
  },
  {
    id: "transparent",
    label: "Transparent",
    tag: "PNG",
    channel: "green",
    background: "none",
    foreground: "#18191b",
    muted: "#575651",
    border: "none",
    accent: "#008f66",
    gridColor: "rgba(24, 25, 27, 0.05)",
    isTransparent: true,
  },
  {
    id: "chalkboard",
    label: "Chalkboard",
    tag: "CHK",
    channel: "green",
    background: "#172721",
    foreground: "#f3f2ea",
    muted: "#9bb3a7",
    border: "#2a443a",
    accent: "#4ade80",
    gridColor: "rgba(243, 242, 234, 0.06)",
    isDark: true,
  },
  {
    id: "blueprint",
    label: "Blueprint",
    tag: "CAD",
    channel: "blue",
    background: "#0f2447",
    foreground: "#f2f6ff",
    muted: "#93b4e6",
    border: "#244375",
    accent: "#60a5fa",
    gridColor: "rgba(147, 180, 230, 0.14)",
    isDark: true,
  },
  {
    id: "op1-slide",
    label: "Anodized Deck",
    tag: "OP1",
    channel: "orange",
    background: "#ecebe6",
    foreground: "#18191b",
    muted: "#575651",
    border: "#c8c6be",
    accent: "#ff5722",
    gridColor: "rgba(24, 25, 27, 0.07)",
  },
  {
    id: "warm-ink",
    label: "Amber OLED",
    tag: "AMB",
    channel: "ochre",
    background: "#1b1610",
    foreground: "#ffd599",
    muted: "#c49a62",
    border: "#3b2f20",
    accent: "#f59e0b",
    gridColor: "rgba(255, 213, 153, 0.08)",
    isDark: true,
  },
  {
    id: "high-contrast",
    label: "Archival Print",
    tag: "PRT",
    channel: "ochre",
    background: "#fefefe",
    foreground: "#111214",
    muted: "#4d4c48",
    border: "#18191b",
    accent: "#d97706",
    gridColor: "rgba(17, 18, 20, 0.05)",
  },
] as const;

export const FORMULA_STARTERS: readonly FormulaStarterPreset[] = [
  {
    id: "quadratic",
    label: "Quadratic",
    category: "Algebra",
    title: "Quadratic Formula",
    equationNumber: "(1)",
    latex: String.raw`x = \frac{-b \pm \sqrt{b^2 - 4ac}}{2a}`,
    plainHint: "x = (-b +- sqrt(b^2 - 4ac)) / (2a)",
  },
  {
    id: "attention",
    label: "Attention (ML)",
    category: "Deep Learning",
    title: "Scaled Dot-Product Attention",
    equationNumber: "(2)",
    latex: String.raw`\operatorname{Attention}(Q, K, V) = \operatorname{softmax}\!\left(\frac{QK^{\top}}{\sqrt{d_k}}\right) V`,
    plainHint: "Attention(Q, K, V) = softmax((Q * K^T) / sqrt(d_k)) * V",
  },
  {
    id: "normal-dist",
    label: "Gaussian PDF",
    category: "Statistics",
    title: "Normal Probability Density",
    equationNumber: "(3)",
    latex: String.raw`f(x) = \frac{1}{\sigma\sqrt{2\pi}} \exp\!\left(-\frac{1}{2}\left(\frac{x - \mu}{\sigma}\right)^2\right)`,
    plainHint: "f(x) = 1 / (sigma * sqrt(2*pi)) * exp(-1/2 * ((x - mu)/sigma)^2)",
  },
  {
    id: "fourier",
    label: "Fourier",
    category: "Calculus",
    title: "Continuous Fourier Transform",
    equationNumber: "(4)",
    latex: String.raw`\hat{f}(\xi) = \int_{-\infty}^{\infty} f(x)\, e^{-2\pi i x \xi}\, dx`,
    plainHint: "f_hat(xi) = int_(-oo)^oo f(x) * e^(-2*pi*i*x*xi) dx",
  },
  {
    id: "loss-mse",
    label: "MSE Loss",
    category: "ML / Stats",
    title: "Mean Squared Error",
    equationNumber: "(5)",
    latex: String.raw`\mathcal{L}(\theta) = \frac{1}{N} \sum_{i=1}^{N} \left(y_i - \hat{y}_i(\theta)\right)^2`,
    plainHint: "L(theta) = (1/N) * sum_(i=1)^N (y_i - y_hat_i)^2",
  },
  {
    id: "matrix-rot",
    label: "3x3 Matrix",
    category: "Linear Algebra",
    title: "Z-Axis Rotation Matrix",
    equationNumber: "(6)",
    latex: String.raw`R_z(\theta) = \begin{pmatrix} \cos\theta & -\sin\theta & 0 \\ \sin\theta & \cos\theta & 0 \\ 0 & 0 & 1 \end{pmatrix}`,
    plainHint: "R_z(theta) = [[cos(theta), -sin(theta), 0], [sin(theta), cos(theta), 0], [0, 0, 1]]",
  },
  {
    id: "piecewise",
    label: "Piecewise",
    category: "Logic",
    title: "Leaky ReLU Activation",
    equationNumber: "(7)",
    latex: String.raw`f(x) = \begin{cases} x & \text{if } x > 0 \\ \alpha x & \text{if } x \le 0 \end{cases}`,
    plainHint: "f(x) = x if x > 0 else alpha * x",
  },
  {
    id: "chemistry",
    label: "Chemistry",
    category: "Chemistry",
    title: "Photosynthesis Reaction",
    equationNumber: "(8)",
    latex: String.raw`\ce{6CO2 + 6H2O ->[h\nu] C6H12O6 + 6O2}`,
    plainHint: "6CO_2 + 6H_2O -> C_6H_12O_6 + 6O_2",
  },
] as const;

export const DEFAULT_FORMULA_CONFIG: FormulaConfig = {
  latex: FORMULA_STARTERS[0]!.latex,
  title: FORMULA_STARTERS[0]!.title,
  equationNumber: FORMULA_STARTERS[0]!.equationNumber,
  displayMode: true,
  theme: "paper",
  aspect: "auto",
  scalePct: 115,
  paddingPx: 56,
  borderRadiusPx: 4,
  strokeBoostPct: 0,
  accentBar: true,
  showGrid: false,
};

export function getFormulaTheme(id: FormulaThemeId): FormulaThemeSpec {
  return FORMULA_THEMES.find((t) => t.id === id) ?? FORMULA_THEMES[0]!;
}

export function sanitizeFormulaConfig(
  incoming: unknown,
  fallback: FormulaConfig = DEFAULT_FORMULA_CONFIG
): FormulaConfig {
  if (!incoming || typeof incoming !== "object") {
    return { ...fallback };
  }
  const raw = incoming as Record<string, unknown>;
  const validThemes = new Set<string>(FORMULA_THEMES.map((t) => t.id));
  const validAspects = new Set<string>(["auto", "16:9", "1:1", "4:3"]);

  const clamp = (val: unknown, min: number, max: number, def: number): number => {
    const n = typeof val === "number" ? val : Number(val);
    if (!Number.isFinite(n)) return def;
    return Math.min(max, Math.max(min, Math.round(n)));
  };

  return {
    latex:
      typeof raw.latex === "string" && raw.latex.trim().length > 0
        ? raw.latex.slice(0, 8000)
        : fallback.latex,
    title:
      typeof raw.title === "string" ? raw.title.slice(0, 96) : fallback.title,
    equationNumber:
      typeof raw.equationNumber === "string"
        ? raw.equationNumber.slice(0, 20)
        : fallback.equationNumber,
    displayMode:
      typeof raw.displayMode === "boolean"
        ? raw.displayMode
        : fallback.displayMode,
    theme:
      typeof raw.theme === "string" && validThemes.has(raw.theme)
        ? (raw.theme as FormulaThemeId)
        : fallback.theme,
    aspect:
      typeof raw.aspect === "string" && validAspects.has(raw.aspect)
        ? (raw.aspect as FormulaAspect)
        : fallback.aspect,
    scalePct: clamp(raw.scalePct, 60, 180, fallback.scalePct),
    paddingPx: clamp(raw.paddingPx, 16, 128, fallback.paddingPx),
    borderRadiusPx: clamp(raw.borderRadiusPx, 0, 16, fallback.borderRadiusPx),
    strokeBoostPct: clamp(raw.strokeBoostPct, 0, 40, fallback.strokeBoostPct),
    accentBar:
      typeof raw.accentBar === "boolean" ? raw.accentBar : fallback.accentBar,
    showGrid:
      typeof raw.showGrid === "boolean" ? raw.showGrid : fallback.showGrid,
  };
}
