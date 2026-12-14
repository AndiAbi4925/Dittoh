"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  IsoDots,
  IsoFaceText,
  IsoLine,
  IsoPlate,
  IsoSolid,
  IsoWire,
} from "@/components/iso/IsoPrimitives";
import { compileIsoScene } from "@/lib/design/iso-scene-compiler";
import type { IsoSceneConfig } from "@/lib/design/iso-scene-types";
import { prefersReducedMotion, useInView } from "@/lib/motion/tactile-loop";

interface IsoInteractiveStageProps {
  config: IsoSceneConfig;
  selectedPartId: string | null;
  onSelectPart: (id: string | null) => void;
  onOrbitDelta: (dAzimuth: number, dElevation: number) => void;
  isAnimating: boolean;
}

export function IsoInteractiveStage({
  config,
  selectedPartId,
  onSelectPart,
  onOrbitDelta,
  isAnimating,
}: IsoInteractiveStageProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ x: number; y: number } | null>(null);
  const isVisible = useInView(stageRef);
  const [animExplode01, setAnimExplode01] = useState<number | undefined>(
    undefined
  );

  useEffect(() => {
    if (!isAnimating || !isVisible || prefersReducedMotion()) {
      return;
    }
    let rafId = 0;
    let lastNow = 0;
    let elapsedMs = 0;
    const periodMs = 2800;

    const tick = (now: number) => {
      const dtMs = lastNow ? Math.min(now - lastNow, 33.33) : 16.67;
      lastNow = now;
      elapsedMs = (elapsedMs + dtMs) % periodMs;
      const t = elapsedMs / periodMs;
      setAnimExplode01(0.5 - 0.5 * Math.cos(t * Math.PI * 2));
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [isAnimating, isVisible]);

  const effectiveExplode01 =
    isAnimating && isVisible ? animExplode01 : undefined;

  const compiled = useMemo(
    () => compileIsoScene(config, effectiveExplode01),
    [effectiveExplode01, config]
  );

  const liveExplodePct = Math.round(
    (effectiveExplode01 !== undefined ? effectiveExplode01 : config.explodePct / 100) * 100
  );

  const selectedLabel = config.parts.find((p) => p.id === selectedPartId)?.label;

  return (
    <IsoPlate
      fig={config.fig}
      title={config.title}
      hint={config.hint}
      readout={
        selectedLabel
          ? `${selectedLabel} · explode ${liveExplodePct}% · ${config.azimuth}deg`
          : `${config.readout} · ${liveExplodePct}%`
      }
      theme={config.theme}
    >
      <div
        ref={stageRef}
        role="application"
        tabIndex={0}
        aria-label={`Interactive isometric diagram: ${config.title}. Drag horizontally or vertically to orbit camera.`}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          dragRef.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerMove={(e) => {
          if (!dragRef.current) return;
          const dx = e.clientX - dragRef.current.x;
          const dy = e.clientY - dragRef.current.y;
          if (Math.abs(dx) >= 4 || Math.abs(dy) >= 4) {
            dragRef.current = { x: e.clientX, y: e.clientY };
            onOrbitDelta(Math.round(dx * 0.25), Math.round(dy * 0.18));
          }
        }}
        onPointerUp={() => {
          dragRef.current = null;
        }}
        onPointerCancel={() => {
          dragRef.current = null;
        }}
        className="mx-auto max-w-[820px] cursor-grab select-none rounded-[8px] active:cursor-grabbing"
      >
        <svg
          className="iso-svg"
          viewBox={`0 0 ${compiled.width} ${compiled.height}`}
          role="img"
          aria-label={`Isometric technical plate titled ${config.title} containing ${config.parts.length} parts.`}
        >
          {compiled.basePlate && (
            <g>
              <path className="iso-halo" d={compiled.basePlate.halo} />
              {compiled.basePlate.feet.map((foot, idx) => (
                <g key={idx}>
                  <IsoSolid paths={foot.flange} tone="lo" crease="none" />
                  <IsoSolid paths={foot.foot} tone="mid" crease="faint" />
                </g>
              ))}
              <IsoSolid paths={compiled.basePlate.slab} tone="mid" crease="faint">
                <IsoLine d={compiled.basePlate.groove} tone="faint" />
                {compiled.basePlate.screws.map((s, idx) => (
                  <g key={idx}>
                    <IsoLine d={s.ring} tone="lo" />
                    <IsoDots points={[s.dot]} size={0.65} tone="mid" />
                  </g>
                ))}
              </IsoSolid>
            </g>
          )}

          {compiled.ruler && (
            <IsoSolid paths={compiled.ruler.slab} tone="lo" crease="none">
              <IsoLine d={compiled.ruler.ticks.minor} tone="lo" />
              <IsoLine d={compiled.ruler.ticks.major} tone="mid" />
            </IsoSolid>
          )}

          {compiled.gridDots.length > 0 && (
            <IsoDots points={compiled.gridDots} size={0.85} tone="lo" />
          )}

          {compiled.wires.map((wire) => (
            <IsoWire
              key={wire.id}
              from={wire.from}
              via={wire.via}
              to={wire.to}
              tone={wire.tone}
              flow={wire.flow}
              dashed={wire.dashed}
            />
          ))}

          {compiled.parts.map((item) => {
            const isSelected = item.id === selectedPartId;
            const lit = item.lit || isSelected;
            return (
              <g
                key={item.id}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectPart(isSelected ? null : item.id);
                }}
                className="cursor-pointer"
              >
                <IsoSolid
                  paths={item.solid}
                  tone={item.tone}
                  lit={lit}
                  crease="lo"
                  inner={
                    item.innerDetail ? (
                      <IsoLine d={item.innerDetail} tone="lo" />
                    ) : undefined
                  }
                >
                  {item.topRing && <IsoLine d={item.topRing} tone="lo" />}
                  {item.ticks && (
                    <>
                      <IsoLine d={item.ticks.minor} tone="lo" />
                      <IsoLine d={item.ticks.major} tone="mid" />
                    </>
                  )}
                  {item.needle && <IsoLine d={item.needle} tone="lit" />}
                  {item.dots && (
                    <IsoDots
                      points={item.dots}
                      size={0.85}
                      tone={lit ? "lit" : "mid"}
                    />
                  )}
                  {item.part.label.trim() && (
                    <IsoFaceText
                      transform={item.labelMatrix}
                      size={4.4}
                      tone={lit ? "lit" : "hi"}
                    >
                      {item.part.label}
                    </IsoFaceText>
                  )}
                </IsoSolid>
              </g>
            );
          })}
        </svg>
      </div>
    </IsoPlate>
  );
}
