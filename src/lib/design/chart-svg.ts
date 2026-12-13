import {
  computeNiceMax,
  computePlotBounds,
  computeSeriesSummary,
  formatChartMetric,
} from "@/lib/design/chart-math";
import { DEFAULT_CHART_CONFIG } from "@/lib/design/chart-parser";
import {
  CHART_THEMES,
  computeChartCanvasSize,
  sanitizeChartConfig,
  type ChartConfig,
} from "@/lib/design/chart-types";

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function renderChartToSvg(rawConfig: ChartConfig): string {
  const cfg = sanitizeChartConfig(rawConfig, DEFAULT_CHART_CONFIG);
  const { width, height } = computeChartCanvasSize(cfg.aspect);
  const theme = CHART_THEMES[cfg.theme];
  const summary = computeSeriesSummary(cfg.rows);
  const { padX, plotX, plotY, plotW, plotH } = computePlotBounds(
    cfg,
    width,
    height
  );

  const parts: string[] = [];
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">`
  );

  if (!cfg.transparentBg) {
    parts.push(`<rect width="${width}" height="${height}" fill="${theme.bg}" />`);
    parts.push(
      `<rect x="22" y="22" width="${width - 44}" height="${height - 44}" rx="20" fill="${theme.card}" stroke="${theme.border}" stroke-width="2" />`
    );
  }

  const titleY = Math.round(height * (cfg.aspect === "9:16" ? 0.085 : 0.11));
  parts.push(
    `<text x="${padX}" y="${titleY}" fill="${theme.ink}" font-family="Inter, system-ui, sans-serif" font-size="36" font-weight="700">${escapeXml(cfg.title)}</text>`
  );
  if (cfg.subtitle.trim()) {
    parts.push(
      `<text x="${padX}" y="${titleY + 30}" fill="${theme.muted}" font-family="Inter, system-ui, sans-serif" font-size="18" font-weight="500">${escapeXml(cfg.subtitle)}</text>`
    );
  }

  if (
    cfg.kind === "trend-bars" ||
    cfg.kind === "highlight-bar" ||
    cfg.kind === "stacked-bar"
  ) {
    const isStacked = cfg.kind === "stacked-bar";
    const maxVal = computeNiceMax(isStacked ? summary.stackedMax : summary.max);
    for (let s = 0; s <= 4; s += 1) {
      const y = Math.round(plotY + plotH - (s / 4) * plotH);
      if (cfg.showGrid || s === 0) {
        parts.push(
          `<line x1="${plotX}" y1="${y}" x2="${plotX + plotW}" y2="${y}" stroke="${s === 0 ? theme.border : theme.grid}" stroke-width="${s === 0 ? 2 : 1}" />`
        );
      }
      parts.push(
        `<text x="${plotX - 12}" y="${y + 4}" text-anchor="end" fill="${theme.muted}" font-family="monospace" font-size="13">${escapeXml(formatChartMetric(Math.round((maxVal * s) / 4), cfg.unitPrefix, cfg.unitSuffix))}</text>`
      );
    }

    const slotW = plotW / cfg.rows.length;
    const barW = Math.min(84, Math.max(20, Math.round(slotW * 0.56)));
    cfg.rows.forEach((row, i) => {
      const cx = Math.round(plotX + slotW * i + slotW / 2);
      const bx = Math.round(cx - barW / 2);
      if (isStacked) {
        const h1 = Math.max(2, Math.round((row.value / maxVal) * plotH));
        const h2 = Math.max(0, Math.round((row.secondaryValue / maxVal) * plotH));
        parts.push(
          `<rect x="${bx}" y="${plotY + plotH - h1}" width="${barW}" height="${h1}" rx="3" fill="${theme.series[0]}" />`
        );
        if (h2 > 0) {
          parts.push(
            `<rect x="${bx}" y="${plotY + plotH - h1 - h2}" width="${barW}" height="${h2}" rx="${cfg.barRadiusPx}" fill="${theme.series[1]}" />`
          );
        }
      } else {
        const bh = Math.max(2, Math.round((row.value / maxVal) * plotH));
        const fill =
          cfg.kind === "highlight-bar"
            ? i === cfg.highlightIndex
              ? theme.accent
              : theme.grid
            : theme.series[i % theme.series.length]!;
        parts.push(
          `<rect x="${bx}" y="${plotY + plotH - bh}" width="${barW}" height="${bh}" rx="${cfg.barRadiusPx}" fill="${fill}" />`
        );
      }
      parts.push(
        `<text x="${cx}" y="${plotY + plotH + 24}" text-anchor="middle" fill="${theme.muted}" font-family="Inter, sans-serif" font-size="14" font-weight="600">${escapeXml(row.label)}</text>`
      );
    });
  } else if (cfg.kind === "smooth-area" || cfg.kind === "multi-line") {
    const maxVal = computeNiceMax(summary.max);
    const stepX = cfg.rows.length > 1 ? plotW / (cfg.rows.length - 1) : plotW;
    const pts = cfg.rows.map((r, i) => ({
      x: Math.round(plotX + i * stepX),
      y: Math.round(plotY + plotH - (r.value / maxVal) * plotH),
      label: r.label,
    }));
    const dLine = pts
      .map((p, idx) => `${idx === 0 ? "M" : "L"}${p.x} ${p.y}`)
      .join(" ");

    if (cfg.kind === "smooth-area" && pts.length >= 2) {
      const areaD = `${dLine} L${pts[pts.length - 1]!.x} ${plotY + plotH} L${pts[0]!.x} ${plotY + plotH} Z`;
      parts.push(`<path d="${areaD}" fill="${theme.accent}" fill-opacity="0.2" />`);
    }
    if (cfg.kind === "multi-line") {
      const secD = cfg.rows
        .map((r, i) => {
          const x = Math.round(plotX + i * stepX);
          const y = Math.round(plotY + plotH - (r.secondaryValue / maxVal) * plotH);
          return `${i === 0 ? "M" : "L"}${x} ${y}`;
        })
        .join(" ");
      parts.push(
        `<path d="${secD}" fill="none" stroke="${theme.series[1]}" stroke-width="${Math.max(2, cfg.strokeWidthPx - 1)}" stroke-linecap="round" />`
      );
    }
    parts.push(
      `<path d="${dLine}" fill="none" stroke="${theme.accent}" stroke-width="${cfg.strokeWidthPx}" stroke-linecap="round" />`
    );
    for (const p of pts) {
      parts.push(
        `<circle cx="${p.x}" cy="${p.y}" r="6" fill="${theme.card}" stroke="${theme.accent}" stroke-width="3" />`
      );
      parts.push(
        `<text x="${p.x}" y="${plotY + plotH + 24}" text-anchor="middle" fill="${theme.muted}" font-family="Inter, sans-serif" font-size="14" font-weight="600">${escapeXml(p.label)}</text>`
      );
    }
  } else if (cfg.kind === "kpi-card") {
    const metric = formatChartMetric(
      summary.lastValue,
      cfg.unitPrefix,
      cfg.unitSuffix
    );
    parts.push(
      `<text x="${padX}" y="${Math.round(height * 0.52)}" fill="${theme.ink}" font-family="Inter, sans-serif" font-size="112" font-weight="700">${escapeXml(metric)}</text>`
    );
    parts.push(
      `<rect x="${padX}" y="${Math.round(height * 0.56)}" width="210" height="38" rx="19" fill="${theme.accent}" />`
    );
    const sign = summary.deltaPct >= 0 ? "+" : "";
    parts.push(
      `<text x="${padX + 105}" y="${Math.round(height * 0.56) + 24}" text-anchor="middle" fill="#fbf8f3" font-family="monospace" font-size="16" font-weight="700">${escapeXml(`${sign}${summary.deltaPct}%`)}</text>`
    );
  } else {
    // Donut & Progress Rings vector arcs
    const cx = Math.round(width * 0.36);
    const cy = Math.round(height * 0.56);
    const r = Math.min(180, Math.round(height * 0.24));
    const total = Math.max(1, summary.total);
    let offset = 0;
    const circ = 2 * Math.PI * r;
    cfg.rows.forEach((row, i) => {
      const seg = (row.value / total) * circ;
      parts.push(
        `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${theme.series[i % theme.series.length]}" stroke-width="44" stroke-dasharray="${seg.toFixed(2)} ${(circ - seg).toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 ${cx} ${cy})" />`
      );
      offset += seg;
    });
    parts.push(
      `<text x="${cx}" y="${cy + 10}" text-anchor="middle" fill="${theme.ink}" font-family="Inter, sans-serif" font-size="40" font-weight="700">${escapeXml(formatChartMetric(summary.total, cfg.unitPrefix, cfg.unitSuffix))}</text>`
    );
  }

  if (cfg.sourceNote.trim()) {
    parts.push(
      `<text x="${padX}" y="${height - 38}" fill="${theme.muted}" font-family="monospace" font-size="13">${escapeXml(cfg.sourceNote.toUpperCase())}</text>`
    );
  }

  parts.push("</svg>");
  return parts.join("\n");
}
