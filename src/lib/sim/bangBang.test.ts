import { describe, expect, it } from "vitest";
import {
  DEFAULT_BANGBANG_PARAMS,
  computeBangBangCommand,
  createInitialBangBangState,
  stepBangBang,
} from "./bangBang";

function runBangBang(
  overrides: Partial<typeof DEFAULT_BANGBANG_PARAMS>,
  seconds: number
) {
  const params = { ...DEFAULT_BANGBANG_PARAMS, ...overrides };
  let state = createInitialBangBangState(params);
  const steps = Math.round(seconds * 60);
  for (let i = 0; i < steps; i += 1) {
    state = stepBangBang(state, params, 1 / 60);
  }
  return state;
}

describe("BangBangChatter simulation", () => {
  it("commands zero force inside the deadband", () => {
    expect(computeBangBangCommand(0.1, 6, 0.2)).toBe(0);
    expect(computeBangBangCommand(-0.1, 6, 0.2)).toBe(0);
    expect(computeBangBangCommand(0.3, 6, 0.2)).toBe(6);
    expect(computeBangBangCommand(-0.3, 6, 0.2)).toBe(-6);
  });

  it("reaches the setpoint and chatters when deadband is zero", () => {
    const state = runBangBang({ deadband: 0, controlDt: 0.08 }, 8);

    expect(state.hasReachedTarget).toBe(true);
    expect(state.crossings).toBeGreaterThanOrEqual(2);
  });

  it("still reaches the target region under a constant external disturbance", () => {
    const state = runBangBang({ disturbanceForce: -2.0, deadband: 0.05 }, 8);

    expect(state.hasReachedTarget).toBe(true);
    expect(Math.abs(state.x - DEFAULT_BANGBANG_PARAMS.targetX)).toBeLessThan(
      1.2
    );
  });
});
