import { describe, expect, it } from "vitest";
import { kalmanPredict, kalmanUpdate } from "./kalman";
import {
  createUniformParticles,
  isAtDoor,
  particleStats,
  predictParticles,
  updateAndResampleParticles,
} from "./particleFilter";

describe("Kalman filter and particle filter simulations", () => {
  it("predict widens variance and update shrinks variance below both prior and sensor", () => {
    const start = { mean: 2.0, variance: 0.4 };
    const predicted = kalmanPredict(start, 1.5, 0.3);
    expect(predicted.mean).toBeCloseTo(3.5, 6);
    expect(predicted.variance).toBeCloseTo(0.7, 6);

    const measurementVariance = 0.5;
    const updated = kalmanUpdate(predicted, 3.9, measurementVariance);

    expect(updated.belief.variance).toBeLessThan(predicted.variance);
    expect(updated.belief.variance).toBeLessThan(measurementVariance);
    expect(updated.kalmanGain).toBeCloseTo(0.7 / 1.2, 5);
  });

  it("collapses multi-modal hallway particle clusters onto the true pose after asymmetric motion", () => {
    // True robot starts at door 0 (x = 4.0 m)
    let trueX = 4.0;
    let particles = createUniformParticles(400, 11);

    // Step 1: Observe door at x = 4 -> particles cluster near ALL 3 doors (4, 9, 16)
    particles = updateAndResampleParticles(particles, isAtDoor(trueX), 12);
    const afterFirstDoor = particleStats(particles);
    expect(afterFirstDoor.fractionNear(4.0, 1.2)).toBeGreaterThan(0.18);
    expect(afterFirstDoor.fractionNear(9.0, 1.2)).toBeGreaterThan(0.18);
    expect(afterFirstDoor.fractionNear(16.0, 1.2)).toBeGreaterThan(0.18);

    // Step 2: Drive +5.0 m right to door 1 (x = 9.0 m) and observe door again
    trueX += 5.0;
    particles = predictParticles(particles, 5.0, 0.2, 13);
    particles = updateAndResampleParticles(particles, isAtDoor(trueX), 14);
    // One small +0.2 m step still at door 1 reinforces the surviving cluster
    particles = predictParticles(particles, 0.2, 0.15, 15);
    trueX += 0.2;
    particles = updateAndResampleParticles(particles, isAtDoor(trueX), 16);

    const localized = particleStats(particles);
    expect(localized.fractionNear(trueX, 1.5)).toBeGreaterThan(0.75);
    expect(Math.abs(localized.mean - trueX)).toBeLessThan(1.0);
  });
});
