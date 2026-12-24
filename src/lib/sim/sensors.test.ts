import { describe, expect, it } from "vitest";
import {
  DEFAULT_NOISE_VS_BIAS_PARAMS,
  DEFAULT_SQUARE_ODOM_PARAMS,
  accelerometerBiasDrift,
  simulateNoiseVsBias,
  simulateSquareOdometry,
} from "./sensors";

describe("Sensors, noise, and dead reckoning simulation", () => {
  it("computes quadratic accelerometer bias drift (0.05 m/s^2 for 60 s = 90 m)", () => {
    expect(accelerometerBiasDrift(0.05, 60)).toBeCloseTo(90, 5);
  });

  it("accumulates large loop-closure error under realistic gyro bias and wheel slip", () => {
    const ideal = simulateSquareOdometry({
      gyroBiasDegPerSec: 0,
      wheelScaleError: 0,
      slipNoiseStd: 0,
      seed: 1,
    });
    const noisy = simulateSquareOdometry(DEFAULT_SQUARE_ODOM_PARAMS);

    expect(ideal.finalErrorM).toBeLessThan(0.5);
    expect(noisy.finalErrorM).toBeGreaterThan(1.0);
  });

  it("shows encoder drift while unbiased beacon stays bounded", () => {
    const res = simulateNoiseVsBias(DEFAULT_NOISE_VS_BIAS_PARAMS);
    // 0.14 m/s bias over 12 s -> ~1.68 m drift
    expect(res.encoderFinalDrift).toBeGreaterThan(1.2);
    expect(res.rawBeaconRmse).toBeLessThan(0.7);
  });
});
