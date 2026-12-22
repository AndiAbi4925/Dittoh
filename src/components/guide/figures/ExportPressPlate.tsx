"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  IsoDots,
  IsoFaceText,
  IsoLine,
  IsoPlate,
  IsoSolid,
} from "@/components/iso/IsoPrimitives";
import { axisVector } from "@/lib/iso";
import {
  prefersReducedMotion,
  stepSpring,
  useInView,
  usePlateReadout,
  useTactileLoop,
} from "@/lib/motion/tactile-loop";
import {
  buildPressGeometry,
  PRESS_HEIGHT,
  PRESS_TIERS,
  PRESS_WIDTH,
  pressCoilPaths,
  pressGaugeNeedle,
} from "@/components/guide/figures/press-geometry";

export function ExportPressPlate() {
  const geom = useMemo(() => buildPressGeometry(), []);
  const [tierIndex, setTierIndex] = useState(2); // Default: 4K UHD unlocked
  const stageRef = useRef<HTMLDivElement>(null);
  const platenRef = useRef<SVGGElement>(null);
  const coilBackRef = useRef<SVGPathElement>(null);
  const coilFrontRef = useRef<SVGPathElement>(null);
  const needleRef = useRef<SVGPathElement>(null);
  const { anchorRef, writeReadout } = usePlateReadout<HTMLDivElement>();

  const dropSpringRef = useRef({ at: PRESS_TIERS[2]!.platenDrop, rate: 0 });
  const needleSpringRef = useRef({ at: PRESS_TIERS[2]!.needleAngle, rate: 0 });
  const targetIndexRef = useRef(2);
  const visible = useInView(stageRef);

  const unitZ = useMemo(() => axisVector(geom.cam, [0, 0, -1]), [geom.cam]);

  const applyFrame = useCallback(
    (drop: number, angle: number) => {
      if (platenRef.current) {
        const tx = (unitZ[0] * drop).toFixed(2);
        const ty = (unitZ[1] * drop).toFixed(2);
        platenRef.current.setAttribute("transform", `translate(${tx} ${ty})`);
      }
      const coils = pressCoilPaths(drop, geom.cam);
      if (coilBackRef.current) {
        coilBackRef.current.setAttribute("d", coils.back);
      }
      if (coilFrontRef.current) {
        coilFrontRef.current.setAttribute("d", coils.front);
      }
      if (needleRef.current) {
        needleRef.current.setAttribute("d", pressGaugeNeedle(angle, geom.cam));
      }
      const tier = PRESS_TIERS[targetIndexRef.current] ?? PRESS_TIERS[2]!;
      writeReadout(tier.readout);
    },
    [geom.cam, unitZ, writeReadout]
  );

  useEffect(() => {
    targetIndexRef.current = tierIndex;
    const tier = PRESS_TIERS[tierIndex] ?? PRESS_TIERS[2]!;
    if (prefersReducedMotion()) {
      dropSpringRef.current = { at: tier.platenDrop, rate: 0 };
      needleSpringRef.current = { at: tier.needleAngle, rate: 0 };
      applyFrame(tier.platenDrop, tier.needleAngle);
    }
  }, [applyFrame, tierIndex]);

  const kick = useTactileLoop((dt, reduced) => {
    const tier = PRESS_TIERS[targetIndexRef.current] ?? PRESS_TIERS[2]!;
    const s1 = stepSpring(
      dropSpringRef.current,
      tier.platenDrop,
      dt,
      280,
      24,
      reduced
    );
    const s2 = stepSpring(
      needleSpringRef.current,
      tier.needleAngle,
      dt,
      340,
      25,
      reduced
    );
    applyFrame(dropSpringRef.current.at, needleSpringRef.current.at);
    return !(s1 && s2);
  }, visible);

  const selectTier = (nextIdx: number) => {
    const clamped = Math.max(0, Math.min(PRESS_TIERS.length - 1, nextIdx));
    setTierIndex(clamped);
    targetIndexRef.current = clamped;
    kick();
  };

  const activeTier = PRESS_TIERS[tierIndex] ?? PRESS_TIERS[2]!;
  const initialCoil = useMemo(
    () => pressCoilPaths(PRESS_TIERS[2]!.platenDrop, geom.cam),
    [geom.cam]
  );

  return (
    <IsoPlate
      id="fig-press"
      fig="Fig 03"
      title="Local 4K & Vector Export Press"
      hint="Click tiers or press Left/Right arrows"
      readout={activeTier.readout}
      keys={[
        { mark: "lit", label: "Active export platen & pressure dial" },
        { mark: "raised", label: "Output sheet stack (PNG / WebM / SVG)" },
      ]}
      caption="Your own CPU and GPU render every frame at full HD, 2K, 4K, or standalone Vector SVG. No watermarks, no credit meters, and no cloud render queues."
      actions={
        <>
          <div className="flex flex-wrap items-center gap-1.5">
            {PRESS_TIERS.map((tier, idx) => (
              <button
                key={tier.id}
                type="button"
                aria-pressed={idx === tierIndex}
                onClick={() => selectTier(idx)}
                className={`whitespace-nowrap rounded-[2px] border px-2.5 py-1.5 font-mono text-[11px] font-semibold transition-colors ${
                  idx === tierIndex
                    ? "border-[var(--highlight)] bg-[var(--ink)] text-[var(--paper)]"
                    : "border-[var(--rule)] bg-[var(--card)] text-[var(--muted-ink)] hover:border-[var(--ink)] hover:text-[var(--ink)]"
                }`}
              >
                {tier.label}
              </button>
            ))}
          </div>
          <Link
            href="/templates"
            className="dittoh-btn dittoh-shadow-accent border border-[var(--highlight-fill)] bg-[var(--highlight-fill)] px-3.5 py-2 text-xs text-[var(--pure-white)] hover:opacity-90"
          >
            Try 32 Recipes
          </Link>
        </>
      }
    >
      <div
        ref={(node) => {
          stageRef.current = node;
          anchorRef.current = node;
        }}
        role="slider"
        tabIndex={0}
        aria-label="Local 4K and Vector Export Press. Step between HD, 2K, 4K, and Vector SVG using Left and Right arrows or click."
        aria-valuemin={1}
        aria-valuemax={4}
        aria-valuenow={tierIndex + 1}
        aria-valuetext={`${activeTier.label} (${activeTier.resolution})`}
        onClick={() => selectTier((tierIndex + 1) % PRESS_TIERS.length)}
        onKeyDown={(event) => {
          if (event.key === "ArrowRight" || event.key === "ArrowUp") {
            event.preventDefault();
            selectTier(tierIndex + 1);
          } else if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
            event.preventDefault();
            selectTier(tierIndex - 1);
          } else if (event.key === "Home") {
            event.preventDefault();
            selectTier(0);
          } else if (event.key === "End") {
            event.preventDefault();
            selectTier(PRESS_TIERS.length - 1);
          }
        }}
        className="mx-auto max-w-[740px] cursor-pointer touch-pan-y select-none rounded-[4px]"
      >
        <svg
          className="iso-svg"
          viewBox={`0 0 ${PRESS_WIDTH} ${PRESS_HEIGHT}`}
          role="img"
          aria-label="Isometric illustration of a mechanical platen press with coil spring, knurled handwheel, and pressure gauge showing unlocked HD, 2K, 4K, and Vector SVG local export tiers."
        >
          <path className="iso-halo" d={geom.halo} />

          {geom.feet.map((foot, idx) => (
            <g key={idx}>
              <IsoSolid paths={foot.flange} tone="lo" crease="none" />
              <IsoSolid paths={foot.foot} tone="mid" crease="faint" />
            </g>
          ))}

          <IsoSolid paths={geom.baseSlab} tone="mid" crease="faint">
            <IsoLine d={geom.baseGroove} tone="faint" />
            {geom.baseScrews.map((screw, idx) => (
              <g key={idx}>
                <IsoLine d={screw.ring} tone="lo" />
                <IsoDots points={[screw.dot]} size={0.6} tone="mid" />
              </g>
            ))}
          </IsoSolid>

          <IsoSolid paths={geom.bedSlab} tone="hi" crease="lo">
            <IsoLine d={geom.bedGroove} tone="faint" />
            <IsoFaceText transform={geom.bedLabelMatrix} size={4.2} tone="mid">
              EXPORT BED · {activeTier.resolution.toUpperCase()}
            </IsoFaceText>
          </IsoSolid>

          {geom.sheets.slice(0, activeTier.sheetCount).map((sheet, idx) => (
            <IsoSolid
              key={idx}
              paths={sheet}
              tone={idx === activeTier.sheetCount - 1 ? "hi" : "mid"}
              lit={idx === activeTier.sheetCount - 1}
              crease="none"
            />
          ))}

          {geom.pillarsBack.map((p, idx) => (
            <IsoSolid key={idx} paths={p} tone="mid" crease="none" />
          ))}

          <path
            ref={coilBackRef}
            className="iso-line"
            data-tone="lo"
            d={initialCoil.back}
          />

          <g
            ref={platenRef}
            transform={`translate(${(unitZ[0] * PRESS_TIERS[2]!.platenDrop).toFixed(2)} ${(unitZ[1] * PRESS_TIERS[2]!.platenDrop).toFixed(2)})`}
          >
            <IsoSolid paths={geom.platen} tone="hi" lit crease="lo">
              <IsoFaceText transform={geom.platenLabelMatrix} size={4.4} tone="lit">
                {activeTier.label.toUpperCase()}
              </IsoFaceText>
            </IsoSolid>
          </g>

          <path
            ref={coilFrontRef}
            className="iso-line"
            data-tone="mid"
            d={initialCoil.front}
          />

          {geom.pillarsFront.map((p, idx) => (
            <IsoSolid key={idx} paths={p} tone="mid" crease="none" />
          ))}

          <IsoSolid paths={geom.crownBeam} tone="hi" crease="lo" />
          <IsoSolid
            paths={geom.handwheel}
            tone="hi"
            crease="lo"
            inner={<IsoLine d={geom.handwheelKnurl} tone="lo" />}
          />

          <IsoSolid paths={geom.gaugeBase} tone="mid" crease="faint" />
          <IsoSolid paths={geom.gaugeDial} tone="hi" crease="lo">
            <IsoLine d={geom.gaugeRing} tone="lo" />
            <IsoLine d={geom.gaugeTicks.minor} tone="lo" />
            <IsoLine d={geom.gaugeTicks.major} tone="mid" />
            <IsoLine d={geom.gaugeHub} tone="hi" />
            <path
              ref={needleRef}
              className="iso-line"
              data-tone="lit"
              d={pressGaugeNeedle(PRESS_TIERS[2]!.needleAngle, geom.cam)}
            />
          </IsoSolid>
        </svg>
      </div>
    </IsoPlate>
  );
}
