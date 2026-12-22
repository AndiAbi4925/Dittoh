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
import { axisVector } from "@/lib/iso";
import {
  follow,
  prefersReducedMotion,
  stepSpring,
  useInView,
  usePlateReadout,
  useTactileLoop,
} from "@/lib/motion/tactile-loop";
import {
  buildRouterGeometry,
  needlePathAtAngle,
  ROUTER_HEIGHT,
  ROUTER_STATIONS,
  ROUTER_WIDTH,
} from "@/components/guide/figures/router-geometry";

export function OmniRouterPlate() {
  const geom = useMemo(() => buildRouterGeometry(), []);
  const [activeIndex, setActiveIndex] = useState(0);
  const stageRef = useRef<HTMLDivElement>(null);
  const carriageRef = useRef<SVGGElement>(null);
  const needleRef = useRef<SVGPathElement>(null);
  const { anchorRef, writeReadout } = usePlateReadout<HTMLDivElement>();

  const posRef = useRef(ROUTER_STATIONS[0]!.xCenter);
  const targetXRef = useRef(ROUTER_STATIONS[0]!.xCenter);
  const needleSpringRef = useRef({ at: -0.9, rate: 0 });
  const visible = useInView(stageRef);

  const unitX = useMemo(() => axisVector(geom.cam, [1, 0, 0]), [geom.cam]);

  const nearestStation = (worldX: number) => {
    let best = ROUTER_STATIONS[0]!;
    let dist = Infinity;
    for (const s of ROUTER_STATIONS) {
      const d = Math.abs(worldX - s.xCenter);
      if (d < dist) {
        dist = d;
        best = s;
      }
    }
    return best;
  };

  const applyFrame = useCallback(
    (x: number, needleAngle: number) => {
      if (carriageRef.current) {
        const tx = (unitX[0] * x).toFixed(2);
        const ty = (unitX[1] * x).toFixed(2);
        carriageRef.current.setAttribute("transform", `translate(${tx} ${ty})`);
      }
      if (needleRef.current) {
        needleRef.current.setAttribute("d", needlePathAtAngle(needleAngle, geom.cam));
      }
      const st = nearestStation(x);
      writeReadout(`${st.code} · ${st.extensions}`);
    },
    [geom.cam, unitX, writeReadout]
  );

  useEffect(() => {
    const st = ROUTER_STATIONS[activeIndex] ?? ROUTER_STATIONS[0]!;
    targetXRef.current = st.xCenter;
    if (prefersReducedMotion()) {
      posRef.current = st.xCenter;
      const angle = ((activeIndex / 3) * 2 - 1) * 1.35;
      needleSpringRef.current = { at: angle, rate: 0 };
      applyFrame(st.xCenter, angle);
    }
  }, [activeIndex, applyFrame]);

  const kick = useTactileLoop((dt, reduced) => {
    posRef.current = follow(posRef.current, targetXRef.current, dt, 0.14, reduced);
    const ratio = (posRef.current + 78) / 156;
    const targetAngle = (ratio * 2 - 1) * 1.35;
    const settled = stepSpring(
      needleSpringRef.current,
      targetAngle,
      dt,
      360,
      24,
      reduced
    );
    applyFrame(posRef.current, needleSpringRef.current.at);
    return !(settled && posRef.current === targetXRef.current);
  }, visible);

  const selectStation = (index: number) => {
    const clamped = Math.max(0, Math.min(ROUTER_STATIONS.length - 1, index));
    setActiveIndex(clamped);
    targetXRef.current = ROUTER_STATIONS[clamped]!.xCenter;
    kick();
  };

  const handlePointer = (clientX: number) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const frac = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const idx = Math.min(
      ROUTER_STATIONS.length - 1,
      Math.floor(frac * ROUTER_STATIONS.length)
    );
    selectStation(idx);
  };

  const activeStation = ROUTER_STATIONS[activeIndex] ?? ROUTER_STATIONS[0]!;
  const initialAngle = -1.35;

  return (
    <IsoPlate
      id="fig-router"
      fig="Fig 02"
      title="OP-1 Four-Channel Omni-Router"
      hint="Hover, click, or use Left/Right arrows"
      readout={`${activeStation.code} · ${activeStation.extensions}`}
      keys={[
        { mark: "red", label: "CH 01 Photo & ASCII" },
        { mark: "blue", label: "CH 02 PDF & Docs" },
        { mark: "green", label: "CH 03 Design & Social" },
        { mark: "ochre", label: "CH 04 Video & Audio" },
      ]}
      caption="Drop any file on the Home Omni-Bar and Dittoh inspects its MIME header in memory, sliding straight into the right studio channel without uploading a byte."
      actions={
        <>
          <div className="flex flex-wrap items-center gap-1.5">
            {ROUTER_STATIONS.map((st, idx) => (
              <button
                key={st.id}
                type="button"
                aria-pressed={idx === activeIndex}
                onClick={() => selectStation(idx)}
                className={`whitespace-nowrap rounded-[2px] border px-2.5 py-1.5 font-mono text-[11px] font-semibold transition-colors ${
                  idx === activeIndex
                    ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]"
                    : "border-[var(--rule)] bg-[var(--card)] text-[var(--muted-ink)] hover:border-[var(--ink)] hover:text-[var(--ink)]"
                }`}
              >
                {st.code}
              </button>
            ))}
          </div>
          <Link
            href={activeStation.href}
            className="dittoh-btn dittoh-shadow-accent border border-[var(--highlight-fill)] bg-[var(--highlight-fill)] px-3.5 py-2 text-xs text-[var(--pure-white)] hover:opacity-90"
          >
            {activeStation.ctaLabel}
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
        aria-label="OP-1 Four-Channel Omni-Router. Use Left and Right arrow keys or hover to move the scanner carriage across all four Dittoh channels."
        aria-valuemin={1}
        aria-valuemax={4}
        aria-valuenow={activeIndex + 1}
        aria-valuetext={`${activeStation.code} ${activeStation.label}: ${activeStation.extensions}`}
        onPointerMove={(e) => {
          if (e.pointerType === "mouse") {
            handlePointer(e.clientX);
          }
        }}
        onClick={(e) => handlePointer(e.clientX)}
        onKeyDown={(event) => {
          if (event.key === "ArrowRight" || event.key === "ArrowUp") {
            event.preventDefault();
            selectStation(activeIndex + 1);
          } else if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
            event.preventDefault();
            selectStation(activeIndex - 1);
          } else if (event.key === "Home") {
            event.preventDefault();
            selectStation(0);
          } else if (event.key === "End") {
            event.preventDefault();
            selectStation(ROUTER_STATIONS.length - 1);
          }
        }}
        className="mx-auto max-w-[740px] cursor-ew-resize touch-pan-y select-none rounded-[4px]"
      >
        <svg
          className="iso-svg"
          viewBox={`0 0 ${ROUTER_WIDTH} ${ROUTER_HEIGHT}`}
          role="img"
          aria-label="Isometric illustration of a four-channel Omni-Router carriage gliding over Photo, PDF, Design, and Video studio blocks."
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

          <IsoSolid paths={geom.rulerSlab} tone="lo" crease="none">
            <IsoLine d={geom.rulerTicks.minor} tone="lo" />
            <IsoLine d={geom.rulerTicks.major} tone="mid" />
          </IsoSolid>

          {geom.rails.map((rail, idx) => (
            <IsoSolid key={idx} paths={rail} tone="mid" crease="faint" />
          ))}
          {geom.endStops.map((stop, idx) => (
            <IsoSolid key={idx} paths={stop} tone="hi" crease="lo" />
          ))}

          {geom.stations.map((station, idx) => {
            const isActive = idx === activeIndex;
            return (
              <g key={station.spec.id}>
                <IsoWire
                  from={station.wireFrom}
                  to={station.wireTo}
                  tone={isActive ? station.spec.tone : "faint"}
                  flow={isActive}
                />
                <IsoSolid
                  paths={station.block}
                  tone={isActive ? "hi" : "mid"}
                  lit={isActive}
                  crease="lo"
                >
                  <IsoDots
                    points={station.dots}
                    size={0.85}
                    tone={isActive ? "lit" : "mid"}
                  />
                  <IsoFaceText
                    transform={station.labelMatrix}
                    size={4.3}
                    tone={isActive ? "lit" : "hi"}
                  >
                    {station.spec.label}
                  </IsoFaceText>
                </IsoSolid>
              </g>
            );
          })}

          <g
            ref={carriageRef}
            transform={`translate(${(unitX[0] * ROUTER_STATIONS[0]!.xCenter).toFixed(2)} ${(unitX[1] * ROUTER_STATIONS[0]!.xCenter).toFixed(2)})`}
          >
            <IsoSolid paths={geom.carriageBase} tone="hi" crease="lo" />
            <IsoSolid paths={geom.carriageHead} tone="hi" crease="lo" />
            <IsoSolid
              paths={geom.carriageKnob}
              tone="mid"
              crease="faint"
              inner={<IsoLine d={geom.carriageKnurl} tone="lo" />}
            />
            <IsoSolid paths={geom.dialPuck} tone="hi" crease="lo">
              <IsoLine d={geom.dialRing} tone="lo" />
              <IsoLine d={geom.dialTicks.minor} tone="lo" />
              <IsoLine d={geom.dialTicks.major} tone="mid" />
              <IsoLine d={geom.dialHub} tone="hi" />
              <path
                ref={needleRef}
                className="iso-line"
                data-tone="lit"
                d={needlePathAtAngle(initialAngle, geom.cam)}
              />
            </IsoSolid>
          </g>
        </svg>
      </div>
    </IsoPlate>
  );
}
