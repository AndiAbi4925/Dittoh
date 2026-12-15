"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef } from "react";
import {
  IsoDots,
  IsoFaceText,
  IsoLine,
  IsoPlate,
  IsoSolid,
  IsoWire,
} from "@/components/iso/IsoPrimitives";
import {
  buildManifestoChassis,
  MANIFESTO_LAYERS,
  MANIFESTO_PLATE_H,
  MANIFESTO_PLATE_W,
  manifestoLayerOffset,
} from "@/components/home/manifesto-engine-geometry";
import {
  prefersReducedMotion,
  stepSpring,
  useInView,
  usePlateReadout,
  useTactileLoop,
} from "@/lib/motion/tactile-loop";

export interface ManifestoEnginePlateProps {
  exploded: boolean;
  activeLayerIndex: number | null;
  onToggleExplode: () => void;
  onSelectLayer: (index: number | null) => void;
}

export function ManifestoEnginePlate({
  exploded,
  activeLayerIndex,
  onToggleExplode,
  onSelectLayer,
}: ManifestoEnginePlateProps) {
  const geom = useMemo(() => buildManifestoChassis(), []);
  const stageRef = useRef<HTMLDivElement>(null);
  const layerRefs = useRef<Array<SVGGElement | null>>([]);
  const { anchorRef, writeReadout } = usePlateReadout<HTMLDivElement>();

  const springsRef = useRef(
    MANIFESTO_LAYERS.map(() => ({ at: exploded ? 1 : 0, rate: 0 }))
  );
  const clockRef = useRef(0);
  const targetStartRef = useRef(0);
  const explodedRef = useRef(exploded);
  const activeLayerRef = useRef<number | null>(activeLayerIndex);
  const visible = useInView(stageRef);

  const paintLayers = useCallback(() => {
    let anyMoving = false;
    MANIFESTO_LAYERS.forEach((_, idx) => {
      const node = layerRefs.current[idx];
      const spring = springsRef.current[idx];
      if (!node || !spring) return;
      const [ox, oy] = manifestoLayerOffset(idx, spring.at, geom.cam);
      if (Math.abs(ox) < 0.05 && Math.abs(oy) < 0.05) {
        node.removeAttribute("transform");
      } else {
        node.setAttribute("transform", `translate(${ox.toFixed(2)} ${oy.toFixed(2)})`);
      }
      if (Math.abs(spring.rate) > 0.002) {
        anyMoving = true;
      }
    });

    const activeIdx = activeLayerRef.current;
    if (activeIdx !== null && MANIFESTO_LAYERS[activeIdx]) {
      writeReadout(MANIFESTO_LAYERS[activeIdx]!.readout);
    } else if (anyMoving) {
      writeReadout(
        explodedRef.current
          ? "taking apart / 4 local layers"
          : "closing up / 4 local layers"
      );
    } else {
      writeReadout(
        explodedRef.current
          ? "apart / 4 local layers / 0 KB uploaded"
          : "assembled / hover or press Space to explode"
      );
    }
  }, [geom.cam, writeReadout]);

  const kick = useTactileLoop((dt, reduced) => {
    clockRef.current += dt;
    const elapsedSinceTrigger = clockRef.current - targetStartRef.current;
    const targetVal = explodedRef.current ? 1 : 0;
    let allSettled = true;

    MANIFESTO_LAYERS.forEach((_, idx) => {
      const staggerIndex = explodedRef.current
        ? MANIFESTO_LAYERS.length - 1 - idx
        : idx;
      const delaySec = staggerIndex * 0.045;
      const s = springsRef.current[idx]!;
      if (reduced || elapsedSinceTrigger >= delaySec) {
        const settled = stepSpring(s, targetVal, dt, 180, 21, reduced);
        if (!settled) allSettled = false;
      } else {
        allSettled = false;
      }
    });

    paintLayers();
    return !allSettled;
  }, visible);

  useEffect(() => {
    explodedRef.current = exploded;
    targetStartRef.current = clockRef.current;
    if (prefersReducedMotion()) {
      const targetVal = exploded ? 1 : 0;
      springsRef.current.forEach((s) => {
        s.at = targetVal;
        s.rate = 0;
      });
      paintLayers();
    } else {
      kick();
    }
  }, [exploded, kick, paintLayers]);

  useEffect(() => {
    activeLayerRef.current = activeLayerIndex;
    paintLayers();
  }, [activeLayerIndex, paintLayers]);

  const readoutText =
    activeLayerIndex !== null && MANIFESTO_LAYERS[activeLayerIndex]
      ? MANIFESTO_LAYERS[activeLayerIndex]!.readout
      : exploded
        ? "apart / 4 local layers / 0 KB uploaded"
        : "assembled / hover or press Space to explode";

  return (
    <IsoPlate
      fig="Fig 04"
      title="Dittoh Local Engine Chassis"
      hint="Click, hover, or press Space / Keys 1-4 inspect layers"
      readout={readoutText}
      keys={[
        { mark: "lit", label: "Inspected local engine layer" },
        { mark: "green", label: "Zero-upload browser bus" },
      ]}
      actions={
        <>
          <button
            type="button"
            onClick={onToggleExplode}
            className="dittoh-btn border border-[var(--rule-strong)] bg-[var(--card)] px-3.5 py-2 text-xs text-[var(--ink)] hover:border-[var(--ink)]"
          >
            {exploded ? "Assemble Chassis" : "Explode 4 Layers"}
          </button>
          <Link
            href="/studio/design/isometric?preset=iso-system-stack"
            className="dittoh-btn dittoh-shadow-accent border border-[var(--highlight)] bg-[var(--highlight)] px-3.5 py-2 text-xs text-[var(--pure-white)] hover:opacity-90"
          >
            Open in Isometric Lab
          </Link>
        </>
      }
    >
      <div
        ref={(node) => {
          stageRef.current = node;
          anchorRef.current = node;
        }}
        role="button"
        tabIndex={0}
        aria-pressed={exploded}
        aria-label="Dittoh Local Engine Chassis. Click or press Space to explode into 4 local layers, or press keys 1 through 4 to highlight a specific layer."
        onClick={onToggleExplode}
        onKeyDown={(event) => {
          if (event.key === " " || event.key === "Enter") {
            event.preventDefault();
            onToggleExplode();
          } else if (event.key >= "1" && event.key <= "4") {
            event.preventDefault();
            onSelectLayer(Number(event.key) - 1);
          } else if (event.key === "ArrowUp") {
            event.preventDefault();
            onSelectLayer(
              activeLayerIndex === null
                ? 0
                : Math.min(MANIFESTO_LAYERS.length - 1, activeLayerIndex + 1)
            );
          } else if (event.key === "ArrowDown") {
            event.preventDefault();
            onSelectLayer(
              activeLayerIndex === null
                ? MANIFESTO_LAYERS.length - 1
                : Math.max(0, activeLayerIndex - 1)
            );
          } else if (event.key === "Escape") {
            onSelectLayer(null);
          }
        }}
        className="mx-auto max-w-[700px] cursor-pointer touch-pan-y select-none rounded-[4px]"
      >
        <svg
          className="iso-svg"
          viewBox={`0 0 ${MANIFESTO_PLATE_W} ${MANIFESTO_PLATE_H}`}
          role="img"
          aria-label="Explodable isometric chassis showing Dittoh's 4 local-first layers: 0 KB Network Gate, 4K Canvas and WASM, 32 Starter Recipes, and Local Runtime Cache."
        >
          <path className="iso-halo" d={geom.halo} />

          {geom.feet.map((foot, idx) => (
            <g key={idx}>
              <IsoSolid paths={foot.flange} tone="lo" crease="none" />
              <IsoSolid paths={foot.foot} tone="mid" crease="faint" />
            </g>
          ))}

          <IsoSolid paths={geom.plinth} tone="mid" crease="faint">
            <IsoLine d={geom.plinthGroove} tone="faint" />
            {geom.screws.map((s, idx) => (
              <g key={idx}>
                <IsoLine d={s.ring} tone="lo" />
                <IsoDots points={[s.dot]} size={0.65} tone="mid" />
              </g>
            ))}
          </IsoSolid>

          {geom.guidePosts.map((post, idx) => (
            <IsoSolid key={idx} paths={post} tone="lo" crease="none" />
          ))}

          {geom.busWires.map((wire, idx) => (
            <IsoWire
              key={idx}
              from={wire.from}
              to={wire.to}
              tone={exploded ? "green" : "faint"}
              dashed={!exploded}
              flow={exploded}
            />
          ))}

          {geom.layers.map((layer, idx) => {
            const isLit =
              activeLayerIndex !== null
                ? activeLayerIndex === idx
                : exploded && idx === 1;
            return (
              <g
                key={layer.spec.code}
                ref={(el) => {
                  layerRefs.current[idx] = el;
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectLayer(activeLayerIndex === idx ? null : idx);
                }}
              >
                <IsoSolid
                  paths={layer.slab}
                  tone={isLit ? "hi" : "mid"}
                  lit={isLit}
                  crease="lo"
                >
                  <IsoDots
                    points={layer.dots}
                    size={0.85}
                    tone={isLit ? "lit" : "mid"}
                  />
                  <IsoFaceText
                    transform={layer.labelMatrix}
                    size={4.4}
                    tone={isLit ? "lit" : "hi"}
                  >
                    {layer.spec.code} / {layer.spec.label}
                  </IsoFaceText>
                </IsoSolid>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Touch & Keyboard Layer Quick-Inspect Bar */}
      <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
        {MANIFESTO_LAYERS.map((layer, idx) => {
          const active = activeLayerIndex === idx;
          return (
            <button
              key={layer.code}
              type="button"
              aria-pressed={active}
              onClick={() => onSelectLayer(active ? null : idx)}
              className={`whitespace-nowrap rounded-[2px] border px-2.5 py-1 font-mono text-[10.5px] font-medium transition-colors ${
                active
                  ? "border-[var(--highlight)] bg-[var(--highlight)] text-[var(--pure-white)]"
                  : "border-[var(--rule)] bg-[var(--paper)] text-[var(--muted-ink)] hover:border-[var(--ink)] hover:text-[var(--ink)]"
              }`}
            >
              {layer.code} / {layer.label}
            </button>
          );
        })}
      </div>
    </IsoPlate>
  );
}
