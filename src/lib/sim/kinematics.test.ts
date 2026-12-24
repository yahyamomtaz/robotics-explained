import { describe, expect, it } from "vitest";
import {
  forwardKinematics,
  minArmClearance,
  solveTwoLinkAnalyticalIK,
  stepDampedJacobianIK,
} from "./kinematics";

describe("Planar kinematics simulation", () => {
  it("computes exact forward kinematics for a 2-link arm", () => {
    const fk = forwardKinematics([0, Math.PI / 2], [2.0, 1.5]);
    expect(fk.endEffector.x).toBeCloseTo(2.0, 6);
    expect(fk.endEffector.y).toBeCloseTo(1.5, 6);
    expect(fk.joints).toHaveLength(3);
  });

  it("round-trips both elbow-up and elbow-down analytical IK solutions", () => {
    const target = { x: 1.8, y: 1.1 };
    const down = solveTwoLinkAnalyticalIK(target, 1.6, 1.4, "elbow-down");
    const up = solveTwoLinkAnalyticalIK(target, 1.6, 1.4, "elbow-up");

    expect(down.reachable).toBe(true);
    expect(up.reachable).toBe(true);
    // Distinct elbow angles
    expect(down.angles[1]).toBeGreaterThan(0);
    expect(up.angles[1]).toBeLessThan(0);

    const fkDown = forwardKinematics(down.angles, [1.6, 1.4]).endEffector;
    const fkUp = forwardKinematics(up.angles, [1.6, 1.4]).endEffector;

    expect(fkDown.x).toBeCloseTo(target.x, 5);
    expect(fkDown.y).toBeCloseTo(target.y, 5);
    expect(fkUp.x).toBeCloseTo(target.x, 5);
    expect(fkUp.y).toBeCloseTo(target.y, 5);
  });

  it("reports near-zero manipulability at full-extension singularity", () => {
    const singular = solveTwoLinkAnalyticalIK({ x: 3.0, y: 0 }, 1.6, 1.4);
    expect(singular.manipulabilityRatio).toBeLessThan(0.05);
  });

  it("converges a 4-link redundant arm to target while clearing an obstacle", () => {
    const lengths = [1.1, 1.0, 0.9, 0.8];
    const target = { x: 2.2, y: 0.6 };
    const obstacle = { x: 1.1, y: 0.25, r: 0.42 };
    let angles = [0.2, -0.1, 0.1, -0.1];

    for (let i = 0; i < 80; i += 1) {
      angles = stepDampedJacobianIK(angles, lengths, target, {
        damping: 0.08,
        stepSize: 0.45,
        obstacle,
        nullSpaceGain: 0.6,
      }).angles;
    }

    const fk = forwardKinematics(angles, lengths);
    expect(Math.hypot(fk.endEffector.x - target.x, fk.endEffector.y - target.y)).toBeLessThan(
      0.08
    );
    expect(minArmClearance(angles, lengths, obstacle)).toBeGreaterThan(-0.05);
  });
});
