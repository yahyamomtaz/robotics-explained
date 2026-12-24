import { describe, expect, it } from "vitest";
import {
  DEFAULT_GRASP_PARAMS,
  evaluateParallelGrasp,
  simulateArmDynamics,
} from "./dynamics";

describe("Robot dynamics and contact grasp simulations", () => {
  it("eliminates heavy-payload gravitational sag when gravity compensation is enabled", () => {
    const noComp = simulateArmDynamics(
      { payloadMass: 2.5, gravityComp: false },
      4.0
    );
    const withComp = simulateArmDynamics(
      { payloadMass: 2.5, gravityComp: true },
      4.0
    );

    expect(noComp.tipErrorM).toBeGreaterThan(0.35);
    expect(withComp.tipErrorM).toBeLessThan(0.03);
  });

  it("classifies stable lift, vertical slip, and off-center rotational tip", () => {
    const stable = evaluateParallelGrasp(DEFAULT_GRASP_PARAMS);
    expect(stable.outcome).toBe("stable");

    const slip = evaluateParallelGrasp({
      ...DEFAULT_GRASP_PARAMS,
      squeezeForceN: 6,
      frictionMu: 0.3,
    });
    expect(slip.outcome).toBe("slip");

    const rotate = evaluateParallelGrasp({
      ...DEFAULT_GRASP_PARAMS,
      comOffsetM: 0.06,
    });
    expect(rotate.outcome).toBe("rotate");
  });
});
