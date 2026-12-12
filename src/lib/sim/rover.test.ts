import { describe, expect, it } from "vitest";
import {
  DEFAULT_ROVER_PARAMS,
  ROVER_TARGET,
  distanceToTarget,
  isOnTargetPad,
  simulateRover,
  wrapAngle,
} from "./rover";

describe("OpenLoopRover simulation", () => {
  it("lands cleanly on the target pad in ideal open-loop mode", () => {
    const finalState = simulateRover({
      ...DEFAULT_ROVER_PARAMS,
      realFloor: false,
      closedLoop: false,
    });

    expect(finalState.done).toBe(true);
    expect(finalState.x).toBeCloseTo(ROVER_TARGET.x, 2);
    expect(finalState.y).toBeCloseTo(ROVER_TARGET.y, 2);
    expect(isOnTargetPad(finalState)).toBe(true);
  });

  it("misses the target pad under real-floor mismatch and slip in open-loop mode", () => {
    const finalState = simulateRover({
      ...DEFAULT_ROVER_PARAMS,
      realFloor: true,
      closedLoop: false,
    });

    expect(finalState.done).toBe(true);
    expect(isOnTargetPad(finalState)).toBe(false);
    expect(distanceToTarget(finalState)).toBeGreaterThan(0.8);
  });

  it("recovers and reaches the target pad on the same real floor when closed-loop is enabled", () => {
    const finalState = simulateRover({
      ...DEFAULT_ROVER_PARAMS,
      realFloor: true,
      closedLoop: true,
    });

    expect(finalState.done).toBe(true);
    expect(isOnTargetPad(finalState)).toBe(true);
    expect(distanceToTarget(finalState)).toBeLessThan(0.2);
  });

  it("wraps angles into [-pi, pi]", () => {
    expect(wrapAngle(3 * Math.PI)).toBeCloseTo(Math.PI, 6);
    expect(wrapAngle(-3 * Math.PI)).toBeCloseTo(-Math.PI, 6);
  });
});
