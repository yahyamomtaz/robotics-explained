import { describe, expect, it } from "vitest";
import {
  DEFAULT_PID_DRONE_PARAMS,
  LATENCY_DEMO_PARAMS,
  computeOvershootPercent,
  simulatePidDrone,
} from "./pidDrone";

describe("PidDrone simulation", () => {
  it("settles cleanly near target altitude with tuned PID gains", () => {
    const finalState = simulatePidDrone(DEFAULT_PID_DRONE_PARAMS, 6.0);

    expect(Math.abs(finalState.y - DEFAULT_PID_DRONE_PARAMS.targetY)).toBeLessThan(
      0.06
    );
    expect(computeOvershootPercent(finalState, DEFAULT_PID_DRONE_PARAMS.targetY)).toBeLessThan(
      15
    );
    expect(finalState.settledAt).not.toBeNull();
  });

  it("sags below target under gravity with pure P + D control (ki = 0)", () => {
    const finalState = simulatePidDrone(
      { kp: 10, ki: 0, kd: 6 },
      6.0
    );

    // Steady-state sag under gravity: mg / kp ≈ 9.81 / 10 ≈ 0.98 m below 3.0 m
    expect(DEFAULT_PID_DRONE_PARAMS.targetY - finalState.y).toBeGreaterThan(0.75);
  });

  it("shows dramatic windup overshoot after pinning when antiWindup is disabled", () => {
    const shared = {
      kp: 12,
      ki: 6.5,
      kd: 6.0,
      maxThrust: 22,
      pinDuration: 2.2,
      pinCeilingY: 1.1,
    };

    const withoutAntiWindup = simulatePidDrone(
      { ...shared, antiWindup: false },
      7.0
    );
    const withAntiWindup = simulatePidDrone(
      { ...shared, antiWindup: true },
      7.0
    );

    expect(withoutAntiWindup.maxY).toBeGreaterThan(withAntiWindup.maxY + 0.5);
  });

  it("destabilizes responsive tuned PID gains when sensor latency is large", () => {
    const zeroLatency = simulatePidDrone(
      { ...LATENCY_DEMO_PARAMS, latencyMs: 0 },
      6.0
    );
    const highLatency = simulatePidDrone(
      { ...LATENCY_DEMO_PARAMS, latencyMs: 150 },
      6.0
    );

    expect(zeroLatency.settledAt).not.toBeNull();
    expect(highLatency.settledAt).toBeNull();
    expect(highLatency.maxY).toBeGreaterThan(zeroLatency.maxY + 0.5);

    const lateSamples = highLatency.history.filter((s) => s.t >= 4.0);
    const lateMin = Math.min(...lateSamples.map((s) => s.y));
    const lateMax = Math.max(...lateSamples.map((s) => s.y));
    expect(lateMax - lateMin).toBeGreaterThan(0.6);
  });
});
