"use client";

import * as React from "react";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
const IN_VIEW_MARGIN = "120px 0px";
const MAX_FRAME_DT = 1 / 30;

export function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia(REDUCED_MOTION_QUERY).matches
  );
}

export function useReducedMotionPref(): boolean {
  return React.useSyncExternalStore(
    (onStoreChange) => {
      if (typeof window === "undefined") {
        return () => {};
      }
      const query = window.matchMedia(REDUCED_MOTION_QUERY);
      query.addEventListener("change", onStoreChange);
      return () => query.removeEventListener("change", onStoreChange);
    },
    prefersReducedMotion,
    () => false
  );
}

export function useInView<T extends Element>(
  ref: React.RefObject<T | null>,
  rootMargin = IN_VIEW_MARGIN
): boolean {
  const [inView, setInView] = React.useState(true);
  const watchedRef = React.useRef<Element | null>(null);
  const observerRef = React.useRef<IntersectionObserver | null>(null);

  React.useEffect(() => {
    const node = ref.current;
    if (typeof IntersectionObserver === "undefined" || !node) {
      return;
    }
    if (node === watchedRef.current) {
      return;
    }
    observerRef.current?.disconnect();
    observerRef.current = null;
    watchedRef.current = node;

    const binding = new IntersectionObserver(
      (entries) => {
        if (watchedRef.current === node && observerRef.current === binding) {
          const latest = entries[entries.length - 1];
          if (latest) {
            setInView(Boolean(latest.isIntersecting));
          }
        }
      },
      { rootMargin }
    );
    observerRef.current = binding;
    binding.observe(node);

    return () => {
      binding.disconnect();
      if (observerRef.current === binding) {
        observerRef.current = null;
      }
      if (watchedRef.current === node) {
        watchedRef.current = null;
      }
    };
  }, [ref, rootMargin]);

  return inView;
}

export function useTactileLoop(
  tick: (dt: number, reduced: boolean) => boolean,
  running: boolean
): () => void {
  const latestRef = React.useRef(tick);
  latestRef.current = tick;
  const frameRef = React.useRef(0);
  const lastRef = React.useRef(0);

  const kick = React.useCallback(() => {
    if (frameRef.current || typeof requestAnimationFrame === "undefined") {
      return;
    }
    lastRef.current = 0;
    const step = (now: number) => {
      const dt = lastRef.current
        ? Math.min((now - lastRef.current) / 1000, MAX_FRAME_DT)
        : 1 / 60;
      lastRef.current = now;
      const keepGoing = latestRef.current(dt, prefersReducedMotion());
      frameRef.current = keepGoing ? requestAnimationFrame(step) : 0;
    };
    frameRef.current = requestAnimationFrame(step);
  }, []);

  React.useEffect(() => {
    if (running) {
      kick();
    } else if (frameRef.current) {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = 0;
    }
    return () => {
      if (frameRef.current) {
        cancelAnimationFrame(frameRef.current);
        frameRef.current = 0;
      }
    };
  }, [running, kick]);

  return kick;
}

export function follow(
  current: number,
  target: number,
  dt: number,
  seconds: number,
  reduced = false
): number {
  if (reduced || seconds <= 0) {
    return target;
  }
  const next = current + (target - current) * (1 - Math.exp(-dt / seconds));
  return Math.abs(target - next) < 1e-3 ? target : next;
}

export interface SpringState {
  at: number;
  rate: number;
}

export function stepSpring(
  state: SpringState,
  target: number,
  dt: number,
  stiffness = 380,
  damping = 28,
  reduced = false
): boolean {
  if (reduced) {
    state.at = target;
    state.rate = 0;
    return true;
  }
  const safeDt = Math.min(Math.max(dt, 0), MAX_FRAME_DT);
  const steps = Math.max(Math.ceil(safeDt * 240), 1);
  const slice = safeDt / steps;
  for (let i = 0; i < steps; i += 1) {
    state.rate +=
      (target - state.at) * stiffness * slice - state.rate * damping * slice;
    state.at += state.rate * slice;
  }
  if (Math.abs(target - state.at) < 5e-4 && Math.abs(state.rate) < 5e-4) {
    state.at = target;
    state.rate = 0;
    return true;
  }
  return false;
}

export function settleCritically(
  state: SpringState,
  target: number,
  dt: number,
  seconds = 0.22,
  reduced = false
): boolean {
  if (reduced || seconds <= 0) {
    state.at = target;
    state.rate = 0;
    return false;
  }
  const safeDt = Math.min(Math.max(dt, 0), MAX_FRAME_DT);
  const w = 1 / seconds;
  const substeps = 4;
  const h = safeDt / substeps;
  for (let i = 0; i < substeps; i += 1) {
    state.rate += (w * w * (target - state.at) - 2 * w * state.rate) * h;
    state.at += state.rate * h;
  }
  if (Math.abs(target - state.at) < 1e-4 && Math.abs(state.rate) < 1e-4) {
    state.at = target;
    state.rate = 0;
    return false;
  }
  return true;
}

export function useEasedValue(target: number, seconds = 0.1): number {
  const [shown, setShown] = React.useState(target);
  const currentRef = React.useRef(target);
  const active = Math.abs(currentRef.current - target) > 1e-3;

  useTactileLoop((dt, reduced) => {
    currentRef.current = follow(currentRef.current, target, dt, seconds, reduced);
    setShown(currentRef.current);
    return currentRef.current !== target;
  }, active);

  React.useEffect(() => {
    if (prefersReducedMotion()) {
      currentRef.current = target;
      setShown(target);
    }
  }, [target]);

  return shown;
}

export function usePlateReadout<T extends Element>() {
  const anchorRef = React.useRef<T>(null);
  const writeReadout = React.useCallback((text: string) => {
    const slot = anchorRef.current
      ?.closest("[data-plate-root]")
      ?.querySelector("[data-plate-readout]");
    if (slot && slot.textContent !== text) {
      slot.textContent = text;
    }
  }, []);
  return { anchorRef, writeReadout };
}
