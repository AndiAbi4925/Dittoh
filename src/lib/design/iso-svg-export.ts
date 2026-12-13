import {
  dotsToSvg,
  ISO_THEMES,
  lineToSvg,
  solidToSvg,
  wireToSvg,
} from "@/lib/iso";
import { compileIsoScene } from "@/lib/design/iso-scene-compiler";
import type { IsoSceneConfig } from "@/lib/design/iso-scene-types";

function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function renderIsoSceneToSvg(
  config: IsoSceneConfig,
  explodeOverride01?: number
): string {
  const compiled = compileIsoScene(config, explodeOverride01);
  const theme = ISO_THEMES[config.theme];
  const padTop = 58;
  const padBottom = 58;
  const padX = 32;
  const totalW = compiled.width + padX * 2;
  const totalH = compiled.height + padTop + padBottom;

  const layers: string[] = [];

  if (compiled.basePlate) {
    for (const f of compiled.basePlate.feet) {
      layers.push(solidToSvg(f.flange, theme, { tone: "lo", crease: "none" }));
      layers.push(solidToSvg(f.foot, theme, { tone: "mid", crease: "faint" }));
    }
    layers.push(solidToSvg(compiled.basePlate.slab, theme, { tone: "mid", crease: "faint" }));
    layers.push(lineToSvg(compiled.basePlate.groove, theme, { tone: "faint" }));
    for (const s of compiled.basePlate.screws) {
      layers.push(lineToSvg(s.ring, theme, { tone: "lo" }));
      layers.push(dotsToSvg([s.dot], theme, { size: 0.7, opacity: 0.5 }));
    }
  }

  if (compiled.ruler) {
    layers.push(solidToSvg(compiled.ruler.slab, theme, { tone: "lo", crease: "none" }));
    layers.push(lineToSvg(compiled.ruler.ticks.minor, theme, { tone: "lo" }));
    layers.push(lineToSvg(compiled.ruler.ticks.major, theme, { tone: "mid" }));
  }

  if (compiled.gridDots.length > 0) {
    layers.push(dotsToSvg(compiled.gridDots, theme, { size: 0.85, opacity: 0.28 }));
  }

  for (const w of compiled.wires) {
    layers.push(
      wireToSvg(w.from, w.to, w.via, theme, {
        tone: w.tone,
        dashed: w.dashed,
        size: 1.5,
      })
    );
  }

  for (const item of compiled.parts) {
    layers.push(
      solidToSvg(item.solid, theme, {
        tone: item.tone,
        crease: "lo",
        lit: item.lit,
      })
    );
    if (item.innerDetail) {
      layers.push(lineToSvg(item.innerDetail, theme, { tone: "lo" }));
    }
    if (item.topRing) {
      layers.push(lineToSvg(item.topRing, theme, { tone: "lo" }));
    }
    if (item.ticks) {
      layers.push(lineToSvg(item.ticks.minor, theme, { tone: "lo" }));
      layers.push(lineToSvg(item.ticks.major, theme, { tone: "mid" }));
    }
    if (item.needle) {
      layers.push(lineToSvg(item.needle, theme, { tone: "lit", width: 1.2 }));
    }
    if (item.dots) {
      layers.push(
        dotsToSvg(item.dots, theme, {
          size: 0.9,
          opacity: 0.85,
          color: item.lit ? theme.lit : theme.dot,
        })
      );
    }
    if (item.part.label.trim()) {
      layers.push(
        `<text transform="${item.labelMatrix}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="4.4" font-weight="600" letter-spacing="0.06em" fill="${item.lit ? theme.lit : theme.hi}">${escapeXml(item.part.label)}</text>`
      );
    }
  }

  const mono = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalW} ${totalH}" width="${totalW}" height="${totalH}">`,
    `<rect x="0.5" y="0.5" width="${totalW - 1}" height="${totalH - 1}" rx="12" fill="${theme.card}" stroke="${theme.lo}" stroke-width="1"/>`,
    `<text x="24" y="28" font-family="${mono}" font-size="11" font-weight="700" letter-spacing="0.06em" fill="${theme.hi}">${escapeXml(config.fig)}</text>`,
    `<text x="${totalW - 24}" y="28" text-anchor="end" font-family="${mono}" font-size="11" font-weight="600" letter-spacing="0.12em" fill="${theme.mid}">${escapeXml(config.title.toUpperCase())}</text>`,
    `<text x="24" y="${totalH - 20}" font-family="${mono}" font-size="10.5" font-weight="500" letter-spacing="0.1em" fill="${theme.mid}">${escapeXml(config.hint.toUpperCase())}</text>`,
    `<text x="${totalW - 24}" y="${totalH - 20}" text-anchor="end" font-family="${mono}" font-size="11" font-weight="600" letter-spacing="0.04em" fill="${theme.hi}">${escapeXml(config.readout)}</text>`,
    `<g transform="translate(${padX} ${padTop})">${layers.join("")}</g>`,
    `</svg>`,
  ].join("");
}
