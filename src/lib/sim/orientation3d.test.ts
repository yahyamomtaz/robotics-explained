import { describe, expect, it } from "vitest";
import { computeEulerGimbal } from "./orientation3d";

describe("3D Euler gimbal orientation", () => {
  it("keeps yaw and roll axes orthogonal at zero pitch", () => {
    const g = computeEulerGimbal(25, 0, 15);
    expect(g.lockAlignment).toBeCloseTo(0, 6);
  });

  it("aligns yaw and roll axes completely at pitch = 90 deg (gimbal lock)", () => {
    const g = computeEulerGimbal(35, 90, 10);
    expect(g.lockAlignment).toBeCloseTo(1, 6);

    // At pitch = +90 deg, increasing yaw by +20 and decreasing roll by -20
    // produces the identical orientation matrix (loss of 1 degree of freedom).
    const a = computeEulerGimbal(30, 90, 20).rTotal;
    const b = computeEulerGimbal(50, 90, 40).rTotal;
    for (let i = 0; i < 9; i += 1) {
      expect(a[i]).toBeCloseTo(b[i], 6);
    }
  });
});
