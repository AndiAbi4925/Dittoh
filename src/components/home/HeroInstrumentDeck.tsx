"use client";

import { useMemo } from "react";
import {
  IsoDots,
  IsoFaceText,
  IsoLine,
  IsoSolid,
} from "@/components/iso/IsoPrimitives";
import {
  buildHeroDeckGeometry,
  HERO_DECK_H,
  HERO_DECK_W,
  heroGaugeNeedleAt,
  heroKnobPointerAt,
  heroScreenBarPaths,
} from "@/components/home/hero-instrument-geometry";
import { useEasedValue } from "@/lib/motion/tactile-loop";

export interface HeroInstrumentDeckProps {
  dialSize: number;
  dialDpi: number;
  dialFps: number;
  dialQuality: number;
  onApplyProfile?: (profile: {
    size: number;
    dpi: number;
    fps: number;
    quality: number;
  }) => void;
}

const CHANNEL_TONES = ["red", "blue", "green", "ochre"] as const;

const HERO_PROFILES = [
  { label: "4K 60fps", size: 46, dpi: 300, fps: 60, quality: 95 },
  { label: "Print 600", size: 72, dpi: 600, fps: 24, quality: 100 },
  { label: "Fast Draft", size: 28, dpi: 144, fps: 30, quality: 75 },
] as const;

export function HeroInstrumentDeck({
  dialSize,
  dialDpi,
  dialFps,
  dialQuality,
  onApplyProfile,
}: HeroInstrumentDeckProps) {
  const geom = useMemo(() => buildHeroDeckGeometry(), []);

  const r0 = useEasedValue((dialSize - 16) / (96 - 16), 0.08);
  const r1 = useEasedValue((dialDpi - 72) / (600 - 72), 0.08);
  const r2 = useEasedValue((dialFps - 24) / (60 - 24), 0.08);
  const r3 = useEasedValue((dialQuality - 50) / (100 - 50), 0.08);

  const ratios: readonly [number, number, number, number] = [r0, r1, r2, r3];
  const barPaths = heroScreenBarPaths(ratios, geom.cam);
  const gaugeNeedle = heroGaugeNeedleAt((r1 + r3) / 2, geom.cam);

  return (
    <div className="iso-scope dittoh-fade-group dittoh-shadow-sm w-full max-w-[320px] rounded-[12px] border border-[var(--rule-strong)] bg-[var(--card)] p-3">
      <div className="mb-1.5 flex items-center justify-between gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--muted-ink)]">
        <span className="text-[var(--ink)]">Fig 00 · OP-1 Deck</span>
        <span className="tabular-nums text-[var(--op-green)]">
          {dialDpi} DPI · {dialFps} FPS
        </span>
      </div>

      <svg
        className="iso-svg"
        viewBox={`0 0 ${HERO_DECK_W} ${HERO_DECK_H}`}
        role="img"
        aria-label={`Live isometric Dittoh hardware deck synced to TYPE ${dialSize}, DPI ${dialDpi}, FPS ${dialFps}, and Quality ${dialQuality}%.`}
      >
        <path className="iso-halo" d={geom.halo} />
        <IsoSolid paths={geom.deckSlab} tone="hi" crease="lo">
          <IsoLine d={geom.deckGroove} tone="faint" />
        </IsoSolid>

        <IsoSolid paths={geom.screenWell} tone="hi" lit crease="faint">
          {barPaths.map((d, idx) => (
            <IsoLine key={idx} d={d} tone={CHANNEL_TONES[idx]!} />
          ))}
          <IsoFaceText transform={geom.screenLabelMatrix} size={3.8} tone="lit">
            {dialSize}PX · Q{dialQuality}%
          </IsoFaceText>
        </IsoSolid>

        {geom.knobs.map((knob, idx) => (
          <IsoSolid
            key={knob.spec.id}
            paths={knob.body}
            tone="hi"
            lit={idx === 0}
            crease="lo"
            inner={<IsoLine d={knob.knurlLines} tone="lo" />}
          >
            <IsoLine
              d={heroKnobPointerAt(knob.spec, ratios[idx] ?? 0.5, geom.cam)}
              tone={CHANNEL_TONES[idx]!}
            />
          </IsoSolid>
        ))}

        <IsoSolid paths={geom.keyBar} tone="mid" crease="faint" />
        <IsoDots points={geom.leds} size={1.1} tone="green" />

        <IsoSolid paths={geom.gaugePuck} tone="hi" crease="lo">
          <IsoLine d={geom.gaugeRing} tone="lo" />
          <IsoLine d={geom.gaugeTicks.minor} tone="lo" />
          <IsoLine d={geom.gaugeTicks.major} tone="mid" />
          <IsoLine d={gaugeNeedle} tone="lit" />
        </IsoSolid>
      </svg>

      {onApplyProfile && (
        <div
          role="group"
          aria-label="Quick hardware profiles"
          className="mt-2 flex items-center justify-between gap-1 border-t border-[var(--rule)] pt-2"
        >
          {HERO_PROFILES.map((prof) => {
            const active =
              prof.size === dialSize &&
              prof.dpi === dialDpi &&
              prof.fps === dialFps &&
              prof.quality === dialQuality;
            return (
              <button
                key={prof.label}
                type="button"
                aria-pressed={active}
                onClick={() => onApplyProfile(prof)}
                className={`flex-1 whitespace-nowrap rounded-[6px] border px-2 py-1 font-mono text-[10px] font-semibold transition-colors ${
                  active
                    ? "border-[var(--highlight)] bg-[var(--highlight-soft)] text-[var(--highlight)]"
                    : "border-[var(--rule)] bg-[var(--paper)] text-[var(--muted-ink)] hover:border-[var(--ink)] hover:text-[var(--ink)]"
                }`}
              >
                {prof.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
