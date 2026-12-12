"use client";

import { useEffect, useRef } from "react";

interface SimulationLoopOptions {
  /** Whether the animation loop is actively advancing time. */
  running: boolean;
  /** Fixed simulation timestep in seconds (e.g. 1 / 60 or 0.01). */
  fixedDt: number;
  /** Called once per fixed physics step. */
  onStep: (dt: number) => void;
  /** Optional cap on simulated steps per animation frame to prevent spiral of death. */
  maxStepsPerFrame?: number;
}

/**
 * Fixed-timestep simulation loop hook backed by requestAnimationFrame.
 * Keeps physics updates deterministic regardless of monitor refresh rate.
 */
export function useSimulationLoop({
  running,
  fixedDt,
  onStep,
  maxStepsPerFrame = 8,
}: SimulationLoopOptions): void {
  const onStepRef = useRef(onStep);
  onStepRef.current = onStep;

  useEffect(() => {
    if (!running) return;

    let rafId = 0;
    let lastTime: number | null = null;
    let accumulator = 0;

    const tick = (now: number) => {
      if (lastTime === null) {
        lastTime = now;
      }
      const frameSeconds = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;
      accumulator += frameSeconds;

      let steps = 0;
      while (accumulator >= fixedDt && steps < maxStepsPerFrame) {
        onStepRef.current(fixedDt);
        accumulator -= fixedDt;
        steps += 1;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [running, fixedDt, maxStepsPerFrame]);
}
