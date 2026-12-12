import { describe, expect, it } from "vitest";
import { DEFAULT_LOOP_RATE_PARAMS, simulateLoopRate } from "./loopRate";

describe("LoopRateExplorer simulation", () => {
  it("completes the curved track cleanly at 50 Hz", () => {
    const finalState = simulateLoopRate({
      ...DEFAULT_LOOP_RATE_PARAMS,
      controlHz: 50,
    });

    expect(finalState.finished).toBe(true);
    expect(finalState.crashed).toBe(false);
    expect(finalState.maxAbsError).toBeLessThan(0.35);
  });

  it("destabilizes and crashes off the track at 2 Hz", () => {
    const finalState = simulateLoopRate({
      ...DEFAULT_LOOP_RATE_PARAMS,
      controlHz: 2,
    });

    expect(finalState.crashed).toBe(true);
    expect(finalState.finished).toBe(false);
  });
});
