"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  IsoDots,
  IsoFaceText,
  IsoLine,
  IsoPlate,
  IsoSolid,
  IsoWire,
} from "@/components/iso/IsoPrimitives";
import { axisVector, iso } from "@/lib/iso";
import {
  prefersReducedMotion,
  stepSpring,
  useInView,
  usePlateReadout,
  useTactileLoop,
} from "@/lib/motion/tactile-loop";
import {
  buildWorkbenchGeometry,
  WORKBENCH_HEIGHT,
  WORKBENCH_WIDTH,
} from "@/components/guide/figures/workbench-geometry";

export function AirGappedWorkbenchPlate() {
  const geom = useMemo(() => buildWorkbenchGeometry(), []);
  const [airGapped, setAirGapped] = useState(true);
  const stageRef = useRef<HTMLDivElement>(null);
  const switchRef = useRef<SVGGElement>(null);
  const fileSheetRef = useRef<SVGGElement>(null);
  const wireRef = useRef<SVGGElement>(null);
  const { anchorRef, writeReadout } = usePlateReadout<HTMLDivElement>();

  const springRef = useRef({ at: 1, rate: 0 });
  const targetRef = useRef(1);
  const visible = useInView(stageRef);

  const slideVec = useMemo(() => axisVector(geom.cam, [0, 18, 0]), [geom.cam]);
  const sheetLiftVec = useMemo(
    () => axisVector(geom.cam, [0, 0, 5.5]),
    [geom.cam]
  );

  const applyFrame = useCallback(
    (val: number) => {
      const clamped = Math.max(0, Math.min(1, val));
      if (switchRef.current) {
        const tx = (slideVec[0] * clamped).toFixed(2);
        const ty = (slideVec[1] * clamped).toFixed(2);
        switchRef.current.setAttribute("transform", `translate(${tx} ${ty})`);
      }
      if (fileSheetRef.current) {
        const lift = (1 - Math.abs(clamped - 0.5) * 2) * 0.6 + clamped * 0.4;
        const sx = (sheetLiftVec[0] * lift).toFixed(2);
        const sy = (sheetLiftVec[1] * lift).toFixed(2);
        fileSheetRef.current.setAttribute("transform", `translate(${sx} ${sy})`);
      }
      if (wireRef.current) {
        const opacity = (1 - clamped * 0.72).toFixed(2);
        wireRef.current.setAttribute("opacity", opacity);
      }
      writeReadout(
        clamped > 0.5
          ? "air-gapped / 0 KB uploaded / local ready"
          : "online / 0 KB uploaded / local RAM"
      );
    },
    [sheetLiftVec, slideVec, writeReadout]
  );

  useEffect(() => {
    targetRef.current = airGapped ? 1 : 0;
    if (prefersReducedMotion()) {
      springRef.current = { at: targetRef.current, rate: 0 };
      applyFrame(targetRef.current);
    }
  }, [airGapped, applyFrame]);

  const kick = useTactileLoop((dt, reduced) => {
    const settled = stepSpring(
      springRef.current,
      targetRef.current,
      dt,
      260,
      22,
      reduced
    );
    applyFrame(springRef.current.at);
    return !settled;
  }, visible);

  const toggleAirGap = () => {
    setAirGapped((prev) => {
      const next = !prev;
      targetRef.current = next ? 1 : 0;
      kick();
      return next;
    });
  };

  return (
    <IsoPlate
      id="fig-workbench"
      fig="Fig 01"
      title="Local Browser Workbench"
      hint="Click or press Space to flip air-gap switch"
      readout={
        airGapped
          ? "air-gapped / 0 KB uploaded / local ready"
          : "online / 0 KB uploaded / local RAM"
      }
      keys={[
        { mark: "lit", label: "Active local engine (WASM / ONNX)" },
        { mark: "green", label: "Internal device bus" },
        { mark: "dashed", label: "Severed external uplink" },
      ]}
      caption="Files enter your browser memory and stay on the left bench. Flipping Airplane Mode disconnects the external jack while Whisper, U-2-Net, PDF, and 4K Canvas engines keep running."
      actions={
        <>
          <button
            type="button"
            onClick={toggleAirGap}
            className="dittoh-btn border border-[var(--rule-strong)] bg-[var(--card)] px-3.5 py-2 text-xs text-[var(--ink)] hover:border-[var(--ink)]"
          >
            {airGapped ? "Reconnect Wire" : "Flip Air-Gap Switch"}
          </button>
          <Link
            href="/studio/docs/to-markdown"
            className="dittoh-btn dittoh-shadow-accent border border-[var(--highlight)] bg-[var(--highlight)] px-3.5 py-2 text-xs text-[var(--pure-white)] hover:opacity-90"
          >
            Test File to MD
          </Link>
        </>
      }
    >
      <div
        ref={(node) => {
          stageRef.current = node;
          anchorRef.current = node;
        }}
        role="switch"
        tabIndex={0}
        aria-checked={airGapped}
        aria-label="Air-gapped local workbench. Press Space or click to toggle Airplane Mode and verify zero uploads."
        onClick={toggleAirGap}
        onKeyDown={(event) => {
          if (event.key === " " || event.key === "Enter") {
            event.preventDefault();
            toggleAirGap();
          }
        }}
        className="mx-auto max-w-[740px] cursor-pointer rounded-[4px]"
      >
        <svg
          className="iso-svg"
          viewBox={`0 0 ${WORKBENCH_WIDTH} ${WORKBENCH_HEIGHT}`}
          role="img"
          aria-label="Isometric illustration of Dittoh local browser workbench showing local Whisper, WASM, U-2-Net, and PDF chips isolated from the external network jack by an air-gap switch."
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
                <IsoDots points={[screw.dot]} size={0.65} tone="mid" />
              </g>
            ))}
          </IsoSolid>

          <IsoSolid paths={geom.rulerSlab} tone="lo" crease="none">
            <IsoLine d={geom.rulerTicks.minor} tone="lo" />
            <IsoLine d={geom.rulerTicks.major} tone="mid" />
          </IsoSolid>

          <IsoSolid
            paths={geom.chassis}
            tone="hi"
            crease="lo"
            inner={<IsoLine d={geom.chassisSeam} tone="faint" />}
          >
            <IsoLine d={geom.chassisGroove} tone="faint" />
            <IsoFaceText transform={geom.chassisLabelMatrix} size={4.4} tone="hi">
              BROWSER SANDBOX · 0 KB OUT
            </IsoFaceText>
          </IsoSolid>

          {geom.chips.map((chip) => (
            <IsoSolid
              key={chip.id}
              paths={chip.slab}
              tone="hi"
              lit={airGapped && (chip.id === "wasm" || chip.id === "whisper")}
              crease="lo"
            >
              <IsoDots
                points={chip.pins}
                size={0.75}
                tone={airGapped ? "lit" : "mid"}
              />
              <IsoFaceText
                transform={chip.labelMatrix}
                size={4}
                tone={airGapped ? "lit" : "hi"}
              >
                {chip.label}
              </IsoFaceText>
            </IsoSolid>
          ))}

          <IsoSolid paths={geom.fileTray} tone="mid" crease="faint" />
          <g
            ref={fileSheetRef}
            transform={`translate(${(sheetLiftVec[0] * 0.4).toFixed(2)} ${(sheetLiftVec[1] * 0.4).toFixed(2)})`}
          >
            <IsoSolid paths={geom.fileSheet} tone="hi" lit crease="faint" />
          </g>
          <IsoDots
            points={geom.localLeds}
            size={1.05}
            tone={airGapped ? "green" : "lit"}
          />

          <IsoWire
            from={geom.localBusWire.from}
            via={geom.localBusWire.via}
            to={geom.localBusWire.to}
            tone="green"
            flow
          />

          <IsoSolid paths={geom.switchHousing} tone="hi" crease="lo">
            <IsoLine d={geom.switchTrack} tone="mid" />
          </IsoSolid>
          <IsoFaceText transform={geom.switchLabelMatrix} size={3.8} tone="mid">
            {airGapped ? "AIR-GAP ON" : "AIR-GAP OFF"}
          </IsoFaceText>

          <g
            ref={switchRef}
            transform={`translate(${slideVec[0].toFixed(2)} ${slideVec[1].toFixed(2)})`}
          >
            <IsoSolid
              paths={geom.switchPuckBase}
              tone="hi"
              lit={airGapped}
              crease="lo"
              inner={<IsoLine d={geom.switchKnurl} tone="lo" />}
            />
          </g>

          <g ref={wireRef} opacity={airGapped ? 0.28 : 1}>
            <IsoWire
              from={geom.externalWire.from}
              via={geom.externalWire.via}
              to={geom.externalWire.to}
              tone={airGapped ? "faint" : "lo"}
              dashed={airGapped}
            />
            <IsoWire
              from={iso([112, 0, 11], geom.cam)}
              to={geom.cloudTerminal}
              tone={airGapped ? "faint" : "lo"}
              dashed
              ends="to"
            />
          </g>

          <IsoSolid paths={geom.gateBlock} tone="mid" crease="faint" />
          <IsoSolid paths={geom.gateJack} tone="mid" crease="faint" />
          <IsoFaceText transform={geom.gateLabelMatrix} size={3.8} tone="lo">
            UPLINK (0 KB)
          </IsoFaceText>
        </svg>
      </div>
    </IsoPlate>
  );
}
